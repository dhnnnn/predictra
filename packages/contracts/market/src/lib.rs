#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, Symbol, Vec,
};

// ---------- Types ----------

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum MarketStatus {
    Open,
    Disputed,
    Resolved,
    Refunded,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Market {
    pub id: u64,
    pub asset_symbol: Symbol,
    pub strike_price: i128,
    pub end_time: u64,
    pub dispute_deadline: u64,
    pub total_yes: i128,
    pub total_no: i128,
    pub status: MarketStatus,
    pub outcome: Option<bool>,
    pub resolved_price: Option<i128>,
}

/// A free-form prediction market (Polymarket style): any yes/no question
/// created and resolved by its creator — e.g. "Will the election happen
/// before 2027?". Pools share the same parimutuel mechanics as price
/// markets but settlement is the resolver's call, not an oracle median.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EventMarket {
    pub id: u64,
    pub question: soroban_sdk::String,
    pub creator: Address,
    pub end_time: u64,
    pub total_yes: i128,
    pub total_no: i128,
    pub status: MarketStatus,
    pub outcome: Option<bool>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Position {
    pub yes_amount: i128,
    pub no_amount: i128,
    pub claimed: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct OracleConfig {
    pub max_deviation_bps: u32,
    pub dispute_window: u64,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    OracleConfig,
    MarketCount,
    Market(u64),
    EventCount,
    Event(u64),
    /// Positions on price markets — separate key from event positions so
    /// that market #1 and event #1 can never collide.
    Position(u64, Address),
    EventPosition(u64, Address),
}

// ---------- Contract ----------

#[contract]
pub struct PredictraMarket;

// Private helpers (not exported as contract functions)
impl PredictraMarket {
    fn sort_ascending(prices: &mut Vec<i128>) {
        let len = prices.len();
        for i in 0..len {
            let mut min_idx = i;
            for j in (i + 1)..len {
                if prices.get(j).unwrap() < prices.get(min_idx).unwrap() {
                    min_idx = j;
                }
            }
            let a = prices.get(i).unwrap();
            let b = prices.get(min_idx).unwrap();
            if min_idx != i {
                prices.set(i, b);
                prices.set(min_idx, a);
            }
        }
    }

    fn median(mut prices: Vec<i128>) -> i128 {
        let len = prices.len();
        if len == 0 {
            panic!("empty prices");
        }
        Self::sort_ascending(&mut prices);
        prices.get(len / 2).unwrap()
    }

    fn spread_bps(prices: &Vec<i128>, median: i128) -> u32 {
        if median <= 0 {
            panic!("invalid median");
        }
        let mut min = prices.get(0).unwrap();
        let mut max = prices.get(0).unwrap();
        for i in 0..prices.len() {
            let p = prices.get(i).unwrap();
            if p < min {
                min = p;
            }
            if p > max {
                max = p;
            }
        }
        (((max - min) * 10_000) / median) as u32
    }

    fn get_market(env: &Env, id: u64) -> Market {
        env.storage()
            .persistent()
            .get(&DataKey::Market(id))
            .unwrap_or_else(|| panic!("market not found"))
    }

    fn save_market(env: &Env, market: &Market) {
        env.storage()
            .persistent()
            .set(&DataKey::Market(market.id), market);
    }

    fn get_event_position(env: &Env, event_id: u64, user: &Address) -> Position {
        env.storage()
            .persistent()
            .get(&DataKey::EventPosition(event_id, user.clone()))
            .unwrap_or(Position {
                yes_amount: 0,
                no_amount: 0,
                claimed: false,
            })
    }

    fn get_position(env: &Env, market_id: u64, user: &Address) -> Position {
        env.storage()
            .persistent()
            .get(&DataKey::Position(market_id, user.clone()))
            .unwrap_or(Position {
                yes_amount: 0,
                no_amount: 0,
                claimed: false,
            })
    }

    fn token_client(env: &Env) -> token::Client {
        let token_id: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .expect("not initialized");
        token::Client::new(env, &token_id)
    }

    fn get_event(env: &Env, id: u64) -> EventMarket {
        env.storage()
            .persistent()
            .get(&DataKey::Event(id))
            .unwrap_or_else(|| panic!("event not found"))
    }
}

#[contractimpl]
impl PredictraMarket {
    /// Initialize contract: admin, settlement token, circuit breaker config.
    pub fn initialize(
        env: Env,
        admin: Address,
        token_id: Address,
        max_deviation_bps: u32,
        dispute_window: u64,
    ) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token_id);
        env.storage().instance().set(
            &DataKey::OracleConfig,
            &OracleConfig {
                max_deviation_bps,
                dispute_window,
            },
        );
        env.storage().instance().set(&DataKey::MarketCount, &0u64);
    }

    /// Create a new binary market (YES/NO) for an asset with a strike price.
    pub fn create_market(
        env: Env,
        creator: Address,
        asset_symbol: Symbol,
        strike_price: i128,
        end_time: u64,
    ) -> u64 {
        creator.require_auth();
        if env.ledger().timestamp() >= end_time {
            panic!("end time must be in the future");
        }
        let config: OracleConfig = env
            .storage()
            .instance()
            .get(&DataKey::OracleConfig)
            .expect("not initialized");

        let count: u64 = env
            .storage()
            .instance()
            .get(&DataKey::MarketCount)
            .unwrap_or(0);
        let id = count + 1;

        let market = Market {
            id,
            asset_symbol,
            strike_price,
            end_time,
            dispute_deadline: end_time + config.dispute_window,
            total_yes: 0,
            total_no: 0,
            status: MarketStatus::Open,
            outcome: None,
            resolved_price: None,
        };
        Self::save_market(&env, &market);
        env.storage().instance().set(&DataKey::MarketCount, &id);

        env.events().publish(("market_created", id), end_time);
        id
    }

    /// Buy a YES/NO position with the settlement token (parimutuel pool).
    pub fn buy_position(env: Env, buyer: Address, market_id: u64, is_yes: bool, amount: i128) {
        buyer.require_auth();
        if amount <= 0 {
            panic!("amount must be positive");
        }
        let mut market = Self::get_market(&env, market_id);
        if market.status != MarketStatus::Open {
            panic!("market is not open");
        }
        if env.ledger().timestamp() >= market.end_time {
            panic!("market has ended");
        }

        let token = Self::token_client(&env);
        token.transfer(&buyer, &env.current_contract_address(), &amount);

        if is_yes {
            market.total_yes += amount;
        } else {
            market.total_no += amount;
        }
        Self::save_market(&env, &market);

        let mut position = Self::get_position(&env, market_id, &buyer);
        if is_yes {
            position.yes_amount += amount;
        } else {
            position.no_amount += amount;
        }
        env.storage()
            .persistent()
            .set(&DataKey::Position(market_id, buyer.clone()), &position);

        env.events()
            .publish(("position_bought", market_id), (buyer, is_yes, amount));
    }

    /// Create a free-form event market (Polymarket style). The creator is
    /// also the resolver — settlement is their call after end_time.
    pub fn create_event_market(
        env: Env,
        creator: Address,
        question: soroban_sdk::String,
        end_time: u64,
    ) -> u64 {
        creator.require_auth();
        if env.ledger().timestamp() >= end_time {
            panic!("end time must be in the future");
        }
        if question.len() == 0 {
            panic!("empty question");
        }
        let count: u64 = env.storage().instance().get(&DataKey::EventCount).unwrap_or(0);
        let id = count + 1;

        let event = EventMarket {
            id,
            question,
            creator: creator.clone(),
            end_time,
            total_yes: 0,
            total_no: 0,
            status: MarketStatus::Open,
            outcome: None,
        };
        env.storage().persistent().set(&DataKey::Event(id), &event);
        env.storage().instance().set(&DataKey::EventCount, &id);

        env.events().publish(("event_created", id), end_time);
        id
    }

    /// Buy YES/NO on an event market (same parimutuel mechanics).
    pub fn buy_event_position(
        env: Env,
        buyer: Address,
        event_id: u64,
        is_yes: bool,
        amount: i128,
    ) {
        buyer.require_auth();
        if amount <= 0 {
            panic!("amount must be positive");
        }
        let mut event = Self::get_event(&env, event_id);
        if event.status != MarketStatus::Open {
            panic!("market is not open");
        }
        if env.ledger().timestamp() >= event.end_time {
            panic!("market has ended");
        }

        let token = Self::token_client(&env);
        token.transfer(&buyer, &env.current_contract_address(), &amount);

        if is_yes {
            event.total_yes += amount;
        } else {
            event.total_no += amount;
        }
        env.storage().persistent().set(&DataKey::Event(event.id), &event);

        let mut position = Self::get_event_position(&env, event_id, &buyer);
        if is_yes {
            position.yes_amount += amount;
        } else {
            position.no_amount += amount;
        }
        env.storage()
            .persistent()
            .set(&DataKey::EventPosition(event_id, buyer.clone()), &position);

        env.events().publish(
            ("event_position_bought", event_id),
            (buyer, is_yes, amount),
        );
    }

    /// Creator resolves the event market, picking the winning side. True =
    /// YES. Creators may settle early (before end_time) when the outcome is
    /// already known — the evidence URL is recorded off-chain. After
    /// resolution the market stays visible but is closed to new positions.
    pub fn resolve_event(env: Env, caller: Address, event_id: u64, outcome: bool) {
        caller.require_auth();
        let mut event = Self::get_event(&env, event_id);
        if caller != event.creator {
            panic!("only creator can resolve");
        }
        match event.status {
            MarketStatus::Open => {}
            _ => panic!("market already settled"),
        }

        event.status = MarketStatus::Resolved;
        event.outcome = Some(outcome);
        env.storage().persistent().set(&DataKey::Event(event_id), &event);
        env.events()
            .publish(("event_resolved", event_id), outcome);
    }

    /// Creator cancels an open event market at any time before resolution.
    /// Every participant is refunded 100% of their stake — the pools are
    /// fully unwound. This lets a creator close a market that is no longer
    /// meaningful (e.g. question became moot) without waiting for end time.
    /// Note: the creator's own stake is NOT auto-refunded; they must call
    /// claim/refund like everyone else so the funds go to the right address.
    pub fn cancel_event(env: Env, caller: Address, event_id: u64) {
        caller.require_auth();
        let mut event = Self::get_event(&env, event_id);
        if caller != event.creator {
            panic!("only creator can cancel");
        }
        match event.status {
            MarketStatus::Open => {}
            _ => panic!("market already settled"),
        }

        event.status = MarketStatus::Refunded;
        env.storage()
            .persistent()
            .set(&DataKey::Event(event_id), &event);
        env.events().publish(("event_cancelled", event_id), ());
    }

    /// Refund a participant's full stake on a cancelled (Refunded) event.
    pub fn claim_event_refund(env: Env, claimer: Address, event_id: u64) -> i128 {
        claimer.require_auth();
        let event = Self::get_event(&env, event_id);
        if event.status != MarketStatus::Refunded {
            panic!("market was not cancelled");
        }

        let mut position = Self::get_event_position(&env, event_id, &claimer);
        if position.claimed {
            panic!("already claimed");
        }
        let refund_amount = position.yes_amount + position.no_amount;
        position.claimed = true;
        env.storage()
            .persistent()
            .set(&DataKey::EventPosition(event_id, claimer.clone()), &position);

        if refund_amount > 0 {
            let token = Self::token_client(&env);
            token.transfer(&env.current_contract_address(), &claimer, &refund_amount);
        }
        env.events()
            .publish(("event_refunded", event_id), (claimer, refund_amount));
        refund_amount
    }

    /// Winner claims proportional parimutuel payout from an event market.
    pub fn claim_event(env: Env, claimer: Address, event_id: u64) -> i128 {
        claimer.require_auth();
        let event = Self::get_event(&env, event_id);
        if event.status != MarketStatus::Resolved {
            panic!("market is not resolved");
        }
        let outcome = event.outcome.expect("outcome");
        let mut position = Self::get_event_position(&env, event_id, &claimer);
        if position.claimed {
            panic!("already claimed");
        }

        let winning_pool = if outcome { event.total_yes } else { event.total_no };
        let losing_pool = if outcome { event.total_no } else { event.total_yes };
        let my_stake = if outcome { position.yes_amount } else { position.no_amount };

        position.claimed = true;
        env.storage()
            .persistent()
            .set(&DataKey::EventPosition(event_id, claimer.clone()), &position);

        if winning_pool == 0 || my_stake == 0 {
            return 0;
        }
        let payout = (my_stake * (winning_pool + losing_pool)) / winning_pool;

        let token = Self::token_client(&env);
        token.transfer(&env.current_contract_address(), &claimer, &payout);
        env.events().publish(("event_claimed", event_id), (claimer, payout));
        payout
    }

    /// View: event market metadata + pools.
    pub fn get_event_view(env: Env, id: u64) -> Option<EventMarket> {
        env.storage().persistent().get(&DataKey::Event(id))
    }

    /// Exit anytime (Polymarket-style liquidity exit): sell part or all of a
    /// YES/NO position on a price market back to the pool before the market
    /// ends. The seller gets their principal back (a conservative par exit —
    /// they give up upside in exchange for liquidity). Solvency is trivial:
    /// the contract always holds exactly total_yes + total_no, and removing
    /// stake at par leaves remaining winners with a strictly better payout
    /// ratio ((Y-s+N)/(Y-s) > (Y+N)/Y), so this cannot be drained.
    pub fn sell_position(
        env: Env,
        seller: Address,
        market_id: u64,
        is_yes: bool,
        amount: i128,
    ) -> i128 {
        seller.require_auth();
        if amount <= 0 {
            panic!("amount must be positive");
        }
        let mut market = Self::get_market(&env, market_id);
        if market.status != MarketStatus::Open {
            panic!("market is not open");
        }
        if env.ledger().timestamp() >= market.end_time {
            panic!("market has ended");
        }

        let mut position = Self::get_position(&env, market_id, &seller);
        let stake = if is_yes {
            position.yes_amount
        } else {
            position.no_amount
        };
        if amount > stake {
            panic!("amount exceeds position");
        }

        if is_yes {
            market.total_yes -= amount;
            position.yes_amount -= amount;
        } else {
            market.total_no -= amount;
            position.no_amount -= amount;
        }
        Self::save_market(&env, &market);
        env.storage()
            .persistent()
            .set(&DataKey::Position(market_id, seller.clone()), &position);

        let token = Self::token_client(&env);
        token.transfer(&env.current_contract_address(), &seller, &amount);
        env.events()
            .publish(("position_sold", market_id), (seller, is_yes, amount));
        amount
    }

    /// Exit anytime on an event market (same mechanics as sell_position).
    pub fn sell_event_position(
        env: Env,
        seller: Address,
        event_id: u64,
        is_yes: bool,
        amount: i128,
    ) -> i128 {
        seller.require_auth();
        if amount <= 0 {
            panic!("amount must be positive");
        }
        let mut event = Self::get_event(&env, event_id);
        if event.status != MarketStatus::Open {
            panic!("market is not open");
        }
        if env.ledger().timestamp() >= event.end_time {
            panic!("market has ended");
        }

        let mut position = Self::get_event_position(&env, event_id, &seller);
        let stake = if is_yes {
            position.yes_amount
        } else {
            position.no_amount
        };
        if amount > stake {
            panic!("amount exceeds position");
        }

        if is_yes {
            event.total_yes -= amount;
            position.yes_amount -= amount;
        } else {
            event.total_no -= amount;
            position.no_amount -= amount;
        }
        env.storage().persistent().set(&DataKey::Event(event_id), &event);
        env.storage()
            .persistent()
            .set(&DataKey::EventPosition(event_id, seller.clone()), &position);

        let token = Self::token_client(&env);
        token.transfer(&env.current_contract_address(), &seller, &amount);
        env.events().publish(
            ("event_position_sold", event_id),
            (seller, is_yes, amount),
        );
        amount
    }

    pub fn get_event_count(env: Env) -> u64 {
        env.storage().instance().get(&DataKey::EventCount).unwrap_or(0)
    }

    /// Resolve a market using the median of oracle prices with circuit breaker.
    /// - If oracle spread <= max_deviation_bps -> Resolved by median.
    /// - If spread > max_deviation_bps -> Disputed (circuit breaker trips).
    pub fn resolve(env: Env, caller: Address, market_id: u64, prices: Vec<i128>) {
        caller.require_auth();
        if prices.len() < 2 {
            panic!("need at least 2 oracle readings");
        }
        let mut market = Self::get_market(&env, market_id);
        let config: OracleConfig = env
            .storage()
            .instance()
            .get(&DataKey::OracleConfig)
            .expect("not initialized");

        if env.ledger().timestamp() < market.end_time {
            panic!("market has not ended");
        }
        match market.status {
            MarketStatus::Open | MarketStatus::Disputed => {}
            _ => panic!("market already settled"),
        }

        let median = Self::median(prices.clone());
        let spread = Self::spread_bps(&prices, median);

        if spread > config.max_deviation_bps {
            // Circuit breaker: postpone resolution until consensus or refund deadline.
            market.status = MarketStatus::Disputed;
            market.resolved_price = None;
            Self::save_market(&env, &market);
            env.events()
                .publish(("market_disputed", market_id), spread);
            return;
        }

        market.status = MarketStatus::Resolved;
        market.outcome = Some(median >= market.strike_price);
        market.resolved_price = Some(median);
        Self::save_market(&env, &market);
        env.events().publish(
            ("market_resolved", market_id),
            (market.outcome.unwrap(), median),
        );
    }

    /// Winner claims proportional parimutuel payout.
    pub fn claim(env: Env, claimer: Address, market_id: u64) -> i128 {
        claimer.require_auth();
        let market = Self::get_market(&env, market_id);
        if market.status != MarketStatus::Resolved {
            panic!("market is not resolved");
        }

        let mut position = Self::get_position(&env, market_id, &claimer);
        if position.claimed {
            panic!("already claimed");
        }

        let is_yes_outcome = market.outcome.expect("outcome missing");
        let winning_stake = if is_yes_outcome {
            position.yes_amount
        } else {
            position.no_amount
        };
        let total_pool = market.total_yes + market.total_no;
        let total_winning = if is_yes_outcome {
            market.total_yes
        } else {
            market.total_no
        };

        position.claimed = true;
        env.storage()
            .persistent()
            .set(&DataKey::Position(market_id, claimer.clone()), &position);

        if winning_stake <= 0 || total_winning <= 0 {
            return 0;
        }

        let payout = (winning_stake * total_pool) / total_winning;
        let token = Self::token_client(&env);
        token.transfer(&env.current_contract_address(), &claimer, &payout);

        env.events()
            .publish(("claim", market_id), (claimer, payout));
        payout
    }

    /// Refund stakes if the dispute window elapsed without oracle consensus.
    pub fn refund(env: Env, user: Address, market_id: u64) -> i128 {
        user.require_auth();
        let market = Self::get_market(&env, market_id);
        if market.status != MarketStatus::Disputed {
            panic!("market is not disputed");
        }
        if env.ledger().timestamp() <= market.dispute_deadline {
            panic!("dispute window still open");
        }

        let mut position = Self::get_position(&env, market_id, &user);
        if position.claimed {
            panic!("already claimed");
        }
        let refund_amount = position.yes_amount + position.no_amount;
        position.claimed = true;
        env.storage()
            .persistent()
            .set(&DataKey::Position(market_id, user.clone()), &position);

        if refund_amount > 0 {
            let token = Self::token_client(&env);
            token.transfer(&env.current_contract_address(), &user, &refund_amount);
        }

        env.events()
            .publish(("refund", market_id), (user, refund_amount));
        refund_amount
    }

    // ---------- Read-only views ----------

    pub fn get_market_view(env: Env, id: u64) -> Option<Market> {
        env.storage().persistent().get(&DataKey::Market(id))
    }

    pub fn get_market_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::MarketCount)
            .unwrap_or(0)
    }

    pub fn get_position_view(env: Env, market_id: u64, user: Address) -> Position {
        Self::get_position(&env, market_id, &user)
    }

    pub fn get_event_position_view(env: Env, event_id: u64, user: Address) -> Position {
        Self::get_event_position(&env, event_id, &user)
    }

    pub fn compute_median(_env: Env, prices: Vec<i128>) -> i128 {
        Self::median(prices)
    }

    pub fn compute_spread_bps(_env: Env, prices: Vec<i128>) -> u32 {
        let median = Self::median(prices.clone());
        Self::spread_bps(&prices, median)
    }
}

// ---------- Tests ----------

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        testutils::{Address as _, Ledger},
        vec, Env,
    };

    struct Setup {
        env: Env,
        contract_id: Address,
        client: PredictraMarketClient<'static>,
        sap: token::StellarAssetClient<'static>,
        token: token::Client<'static>,
        admin: Address,
        alice: Address,
        bob: Address,
    }

    fn setup() -> Setup {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().with_mut(|l| l.timestamp = 1_000);

        let admin = Address::generate(&env);
        let token_admin = Address::generate(&env);
        let alice = Address::generate(&env);
        let bob = Address::generate(&env);

        let token_contract = env.register_stellar_asset_contract_v2(token_admin);
        let token_address = token_contract.address();
        let sap = token::StellarAssetClient::new(&env, &token_address);
        let token_client = token::Client::new(&env, &token_address);

        let contract_id = env.register(PredictraMarket, ());
        let client = PredictraMarketClient::new(&env, &contract_id);

        // max_deviation_bps = 500 (5%), dispute_window = 43_200s (12h)
        client.initialize(&admin, &token_client.address, &500, &43_200);

        sap.mint(&alice, &10_000);
        sap.mint(&bob, &10_000);

        Setup {
            env,
            contract_id,
            client,
            sap,
            token: token_client,
            admin,
            alice,
            bob,
        }
    }

    fn open_market(s: &Setup) -> u64 {
        // XLM above 0.15 (1_500_000 scaled 1e7), ends at timestamp 10_000
        s.client.create_market(
            &s.admin,
            &Symbol::new(&s.env, "XLM"),
            &1_500_000,
            &10_000,
        )
    }

    #[test]
    fn test_full_flow_resolve_and_claim() {
        let s = setup();
        let market_id = open_market(&s);

        // Alice buys YES 100, Bob buys NO 50 -> pool = 150
        s.client.buy_position(&s.alice, &market_id, &true, &100);
        s.client.buy_position(&s.bob, &market_id, &false, &50);

        let market = s.client.get_market_view(&market_id).unwrap();
        assert_eq!(market.total_yes, 100);
        assert_eq!(market.total_no, 50);
        assert_eq!(market.status, MarketStatus::Open);

        // Market ended; oracles agree (spread 121 bps <= 500): median 1_650_000 >= strike 1_500_000 -> YES
        s.env.ledger().with_mut(|l| l.timestamp = 10_500);
        s.client.resolve(
            &s.admin,
            &market_id,
            &vec![&s.env, 1_640_000, 1_650_000, 1_660_000],
        );

        let market = s.client.get_market_view(&market_id).unwrap();
        assert_eq!(market.status, MarketStatus::Resolved);
        assert_eq!(market.outcome, Some(true));
        assert_eq!(market.resolved_price, Some(1_650_000));

        // Alice (winner, 100/150 of pool) claims 150
        let payout = s.client.claim(&s.alice, &market_id);
        assert_eq!(payout, 150);
        assert_eq!(s.token.balance(&s.alice), 10_050); // 10_000 - 100 + 150

        // Bob (loser) claims 0
        let payout = s.client.claim(&s.bob, &market_id);
        assert_eq!(payout, 0);
        assert_eq!(s.token.balance(&s.bob), 9_950); // 10_000 - 50
    }

    #[test]
    fn test_no_outcome_wins_when_median_below_strike() {
        let s = setup();
        let market_id = open_market(&s);

        s.client.buy_position(&s.alice, &market_id, &true, &100);
        s.client.buy_position(&s.bob, &market_id, &false, &50);

        s.env.ledger().with_mut(|l| l.timestamp = 10_500);
        // Median 1_400_000 < strike 1_500_000 (spread 142 bps <= 500) -> NO wins
        s.client.resolve(
            &s.admin,
            &market_id,
            &vec![&s.env, 1_390_000, 1_400_000, 1_410_000],
        );

        let market = s.client.get_market_view(&market_id).unwrap();
        assert_eq!(market.outcome, Some(false));

        // Bob (NO winner, 50/150) claims 150
        let payout = s.client.claim(&s.bob, &market_id);
        assert_eq!(payout, 150);
    }

    #[test]
    fn test_circuit_breaker_trips_on_deviation() {
        let s = setup();
        let market_id = open_market(&s);

        s.client.buy_position(&s.alice, &market_id, &true, &100);
        s.client.buy_position(&s.bob, &market_id, &false, &50);

        s.env.ledger().with_mut(|l| l.timestamp = 10_500);
        // Chainlink deviates wildly: spread = (5_000_000 - 1_600_000)*10_000/1_650_000 ≈ 20_606 bps > 500
        s.client.resolve(
            &s.admin,
            &market_id,
            &vec![&s.env, 1_600_000, 1_650_000, 5_000_000],
        );

        let market = s.client.get_market_view(&market_id).unwrap();
        assert_eq!(market.status, MarketStatus::Disputed);
        assert_eq!(market.outcome, None);

        // Claims are rejected while disputed
        let result = s.client.try_claim(&s.alice, &market_id);
        assert!(result.is_err());
    }

    #[test]
    fn test_refund_after_dispute_timeout() {
        let s = setup();
        let market_id = open_market(&s);

        s.client.buy_position(&s.alice, &market_id, &true, &100);
        s.client.buy_position(&s.bob, &market_id, &false, &50);

        s.env.ledger().with_mut(|l| l.timestamp = 10_500);
        s.client.resolve(
            &s.admin,
            &market_id,
            &vec![&s.env, 1_600_000, 1_650_000, 5_000_000],
        );
        assert_eq!(
            s.client.get_market_view(&market_id).unwrap().status,
            MarketStatus::Disputed
        );

        // Refund rejected while dispute window (12h) is still open
        let result = s.client.try_refund(&s.alice, &market_id);
        assert!(result.is_err());

        // After dispute_deadline (end_time 10_000 + 43_200), everyone gets refunds
        s.env.ledger().with_mut(|l| l.timestamp = 10_000 + 43_200 + 1);
        let refunded = s.client.refund(&s.alice, &market_id);
        assert_eq!(refunded, 100);
        let refunded = s.client.refund(&s.bob, &market_id);
        assert_eq!(refunded, 50);

        assert_eq!(s.token.balance(&s.alice), 10_000);
        assert_eq!(s.token.balance(&s.bob), 10_000);
    }

    #[test]
    fn test_consensus_recovers_after_dispute() {
        let s = setup();
        let market_id = open_market(&s);

        s.client.buy_position(&s.alice, &market_id, &true, &100);
        s.client.buy_position(&s.bob, &market_id, &false, &50);

        s.env.ledger().with_mut(|l| l.timestamp = 10_500);
        s.client.resolve(
            &s.admin,
            &market_id,
            &vec![&s.env, 1_600_000, 1_650_000, 5_000_000],
        );
        assert_eq!(
            s.client.get_market_view(&market_id).unwrap().status,
            MarketStatus::Disputed
        );

        // Oracles come back to agreement -> market resolves normally
        s.client.resolve(
            &s.admin,
            &market_id,
            &vec![&s.env, 1_640_000, 1_650_000, 1_660_000],
        );
        let market = s.client.get_market_view(&market_id).unwrap();
        assert_eq!(market.status, MarketStatus::Resolved);
        assert_eq!(market.outcome, Some(true));

        let payout = s.client.claim(&s.alice, &market_id);
        assert_eq!(payout, 150);
    }

    #[test]
    fn test_create_market_validation() {
        let s = setup();
        // end_time in the past is rejected
        let result = s.client.try_create_market(
            &s.admin,
            &Symbol::new(&s.env, "XLM"),
            &1_500_000,
            &500,
        );
        assert!(result.is_err());
    }

    #[test]
    fn test_median_and_spread_helpers() {
        let s = setup();
        let median = s.client.compute_median(&vec![&s.env, 1_650_000, 2_500_000, 1_640_000]);
        assert_eq!(median, 1_650_000);

        let spread = s.client.compute_spread_bps(&vec![&s.env, 1_640_000, 1_650_000, 1_660_000]);
        // (1_660_000 - 1_640_000) * 10_000 / 1_650_000 ≈ 121 bps
        assert_eq!(spread, 121);
    }

    #[test]
    fn test_sell_position_exit_anytime() {
        let s = setup();
        let market_id = open_market(&s);

        // Alice buys YES 100, Bob buys NO 50 -> pool 150, contract holds 150
        s.client.buy_position(&s.alice, &market_id, &true, &100);
        s.client.buy_position(&s.bob, &market_id, &false, &50);

        // Alice exits half her YES position before end: gets principal back
        let got = s.client.sell_position(&s.alice, &market_id, &true, &40);
        assert_eq!(got, 40);

        let market = s.client.get_market_view(&market_id).unwrap();
        assert_eq!(market.total_yes, 60);
        assert_eq!(market.total_no, 50);
        assert_eq!(s.token.balance(&s.alice), 10_000 - 100 + 40);

        // Oversell must fail
        let res = s.client.try_sell_position(&s.alice, &market_id, &true, &100);
        assert!(res.is_err());

        // Bob exits all his NO
        let got2 = s.client.sell_position(&s.bob, &market_id, &false, &50);
        assert_eq!(got2, 50);
        let market2 = s.client.get_market_view(&market_id).unwrap();
        assert_eq!(market2.total_no, 0);

        // Resolve with YES; alice still has 60 YES -> pool 60, she takes all
        s.env.ledger().with_mut(|l| l.timestamp = 10_500);
        s.client.resolve(
            &s.admin,
            &market_id,
            &vec![&s.env, 1_640_000, 1_650_000, 1_660_000],
        );
        let payout = s.client.claim(&s.alice, &market_id);
        assert_eq!(payout, 60);
        assert_eq!(s.token.balance(&s.alice), 10_000 - 100 + 40 + 60);
    }

    #[test]
    fn test_sell_event_position_exit_anytime() {
        let s = setup();
        let event_id = s
            .client
            .create_event_market(&s.alice, &soroban_sdk::String::from_str(&s.env, "Will it happen?"), &10_000);

        s.client.buy_event_position(&s.alice, &event_id, &true, &100);
        s.client.buy_event_position(&s.bob, &event_id, &false, &50);

        let got = s.client.sell_event_position(&s.alice, &event_id, &true, &100);
        assert_eq!(got, 100);
        let event = s.client.get_event_view(&event_id).unwrap();
        assert_eq!(event.total_yes, 0);
        assert_eq!(s.token.balance(&s.alice), 10_000);

        // Event positions must not collide with same-id price-market positions
        let pos = s.client.get_event_position_view(&event_id, &s.alice);
        assert_eq!(pos.yes_amount, 0); // fully sold
        let res = s.client.try_sell_event_position(&s.alice, &event_id, &true, &1);
        assert!(res.is_err()); // nothing left to sell
    }

    #[test]
    fn test_buy_event_position_accumulates() {
        let s = setup();
        let event_id = s.client.create_event_market(
            &s.alice,
            &soroban_sdk::String::from_str(&s.env, "Will it happen?"),
            &10_000,
        );

        s.client.buy_event_position(&s.alice, &event_id, &true, &100);
        s.client.buy_event_position(&s.alice, &event_id, &true, &50);
        s.client.buy_event_position(&s.alice, &event_id, &false, &20);

        let event = s.client.get_event_view(&event_id).unwrap();
        assert_eq!(event.total_yes, 150);
        assert_eq!(event.total_no, 20);

        let pos = s.client.get_event_position_view(&event_id, &s.alice);
        assert_eq!(pos.yes_amount, 150);
        assert_eq!(pos.no_amount, 20);

        // Ensure event position storage is independent from price-market position storage.
        let price_pos = s.client.get_position_view(&event_id, &s.alice);
        assert_eq!(price_pos.yes_amount, 0);
        assert_eq!(price_pos.no_amount, 0);
    }
}
