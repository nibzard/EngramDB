//! Core memory representation and data structures
//!
//! This module contains the fundamental data structures for representing
//! memories in the EngramDB system.

pub mod access_history;
pub mod connection;
pub mod memory_node;
mod temporal_layer;

pub use access_history::AccessHistory;
pub use connection::Connection;
pub use memory_node::{Content, MemoryNode, MemoryNodeType};
pub use temporal_layer::TemporalLayer;

use serde::{Deserialize, Serialize};

/// Represents different types of attribute values that can be stored in a MemoryNode
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum AttributeValue {
    /// String value
    String(String),
    /// Integer value
    Integer(i64),
    /// Float value
    Float(f64),
    /// Boolean value
    Boolean(bool),
    /// List of attribute values
    List(Vec<AttributeValue>),
    /// Array values (alias for List for backward compatibility)
    Array(Vec<AttributeValue>),
    /// Nested map of attribute values
    Map(std::collections::HashMap<String, AttributeValue>),
}

impl From<f32> for AttributeValue {
    fn from(value: f32) -> Self {
        AttributeValue::Float(value as f64)
    }
}

impl std::fmt::Display for AttributeValue {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::String(s) => write!(f, "\"{}\"", s),
            Self::Integer(i) => write!(f, "{}", i),
            Self::Float(fl) => write!(f, "{}", fl),
            Self::Boolean(b) => write!(f, "{}", b),
            Self::List(list) | Self::Array(list) => {
                write!(f, "[")?;
                for (i, item) in list.iter().enumerate() {
                    if i > 0 {
                        write!(f, ", ")?;
                    }
                    write!(f, "{}", item)?;
                }
                write!(f, "]")
            }
            Self::Map(map) => {
                write!(f, "{{")?;
                for (i, (key, value)) in map.iter().enumerate() {
                    if i > 0 {
                        write!(f, ", ")?;
                    }
                    write!(f, "\"{}\": {}", key, value)?;
                }
                write!(f, "}}")
            }
        }
    }
}
