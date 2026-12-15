#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, Symbol, Vec};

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
}

#[contracttype]
pub enum DataKey {
    Admin,
    MarketCount,
    Market(u64),
}

#[contract]
pub struct PredictraMarket;

#[contractimpl]
impl PredictraMarket {
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::MarketCount, &0u64);
    }

    pub fn create_market(
        env: Env,
        creator: Address,
        asset_symbol: Symbol,
        strike_price: i128,
        end_time: u64,
        dispute_window: u64,
    ) -> u64 {
        creator.require_auth();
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
            dispute_deadline: end_time + dispute_window,
            total_yes: 0,
            total_no: 0,
            status: MarketStatus::Open,
        };

        env.storage().persistent().set(&DataKey::Market(id), &market);
        env.storage().instance().set(&DataKey::MarketCount, &id);
        id
    }

    pub fn get_market(env: Env, id: u64) -> Option<Market> {
        env.storage().persistent().get(&DataKey::Market(id))
    }

    pub fn compute_median(_env: Env, mut prices: Vec<i128>) -> i128 {
        let len = prices.len();
        if len == 0 {
            panic!("empty prices");
        }
        for i in 0..len {
            for j in 0..(len - 1 - i) {
                let a = prices.get(j).unwrap();
                let b = prices.get(j + 1).unwrap();
                if a > b {
                    prices.set(j, b);
                    prices.set(j + 1, a);
                }
            }
        }
        prices.get(len / 2).unwrap()
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, vec, Env, Symbol};

    #[test]
    fn test_create_market_and_median() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(PredictraMarket, ());
        let client = PredictraMarketClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        client.initialize(&admin);

        let market_id = client.create_market(
            &admin,
            &Symbol::new(&env, "XLM"),
            &1_500_000,
            &1_798_416_000,
            &43_200,
        );
        assert_eq!(market_id, 1);

        let market = client.get_market(&1).unwrap();
        assert_eq!(market.status, MarketStatus::Open);

        let median = client.compute_median(&vec![&env, 1_650_000, 2_500_000, 1_640_000]);
        assert_eq!(median, 1_650_000);
    }
}
