#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, Env, Symbol};

#[contracttype]
pub enum OracleKey {
    Price(Symbol),
}

#[contract]
pub struct MockOracle;

#[contractimpl]
impl MockOracle {
    pub fn set_price(env: Env, asset: Symbol, price: i128) {
        env.storage().persistent().set(&OracleKey::Price(asset), &price);
    }

    pub fn get_price(env: Env, asset: Symbol) -> i128 {
        env.storage()
            .persistent()
            .get(&OracleKey::Price(asset))
            .unwrap_or(0)
    }
}
