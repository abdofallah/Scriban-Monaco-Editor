// syntax/ScriptBinaryOperator.js
export const ScriptBinaryOperator = {
    None: 'None',
    EmptyCoalescing: 'EmptyCoalescing',       // ??
    NotEmptyCoalescing: 'NotEmptyCoalescing', // ?!
    Or: 'Or',                                 // ||
    And: 'And',                               // &&
    BinaryOr: 'BinaryOr',                     // |
    BinaryAnd: 'BinaryAnd',                   // &
    CompareEqual: 'CompareEqual',             // ==
    CompareNotEqual: 'CompareNotEqual',       // !=
    CompareLessOrEqual: 'CompareLessOrEqual', // <=
    CompareGreaterOrEqual: 'CompareGreaterOrEqual', // >=
    CompareLess: 'CompareLess',               // <
    CompareGreater: 'CompareGreater',         // >
    LiquidContains: 'LiquidContains',         // contains
    LiquidStartsWith: 'LiquidStartsWith',     // startsWith
    LiquidEndsWith: 'LiquidEndsWith',         // endsWith
    LiquidHasKey: 'LiquidHasKey',             // hasKey
    LiquidHasValue: 'LiquidHasValue',         // hasValue
    Add: 'Add',                               // +
    Subtract: 'Subtract',                     // -
    Multiply: 'Multiply',                     // *
    Divide: 'Divide',                         // /
    DivideRound: 'DivideRound',               // //
    Modulus: 'Modulus',                       // %
    ShiftLeft: 'ShiftLeft',                   // <<
    ShiftRight: 'ShiftRight',                 // >>
    Power: 'Power',                           // ^
    RangeInclude: 'RangeInclude',             // ..
    RangeExclude: 'RangeExclude',             // ..<
    Custom: 'Custom'
};