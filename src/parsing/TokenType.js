// parsing/TokenType.js

export const TokenType = {
    Invalid: 'Invalid',
    FrontMatterMarker: 'FrontMatterMarker',
    CodeEnter: 'CodeEnter',           // {{
    LiquidTagEnter: 'LiquidTagEnter', // {%
    CodeExit: 'CodeExit',             // }}
    LiquidTagExit: 'LiquidTagExit',   // %}
    Raw: 'Raw',
    Escape: 'Escape',
    EscapeEnter: 'EscapeEnter',
    EscapeExit: 'EscapeExit',
    NewLine: 'NewLine',
    Whitespace: 'Whitespace',
    WhitespaceFull: 'WhitespaceFull',
    Comment: 'Comment',
    CommentMulti: 'CommentMulti',
    IdentifierSpecial: 'IdentifierSpecial', // $var
    Identifier: 'Identifier',
    Integer: 'Integer',
    HexaInteger: 'HexaInteger',
    BinaryInteger: 'BinaryInteger',
    Float: 'Float',
    String: 'String',
    InterpolatedString: 'InterpolatedString',
    BeginInterpolatedString: 'BeginInterpolatedString',
    ContinuationInterpolatedString: 'ContinuationInterpolatedString',
    EndingInterpolatedString: 'EndingInterpolatedString',
    ImplicitString: 'ImplicitString',
    VerbatimString: 'VerbatimString',
    SemiColon: 'SemiColon',           // ;
    Arroba: 'Arroba',                 // @
    Caret: 'Caret',                   // ^
    DoubleCaret: 'DoubleCaret',       // ^^
    Colon: 'Colon',                   // :
    Equal: 'Equal',                   // =
    VerticalBar: 'VerticalBar',       // |
    PipeGreater: 'PipeGreater',       // |>
    Exclamation: 'Exclamation',       // !
    DoubleAmp: 'DoubleAmp',           // &&
    DoubleVerticalBar: 'DoubleVerticalBar', // ||
    Amp: 'Amp',                       // &
    Question: 'Question',             // ?
    DoubleQuestion: 'DoubleQuestion', // ??
    QuestionDot: 'QuestionDot',       // ?.
    QuestionExclamation: 'QuestionExclamation', // ?!
    DoubleEqual: 'DoubleEqual',       // ==
    ExclamationEqual: 'ExclamationEqual', // !=
    Less: 'Less',                     // <
    Greater: 'Greater',               // >
    LessEqual: 'LessEqual',           // <=
    GreaterEqual: 'GreaterEqual',     // >=
    Divide: 'Divide',                 // /
    DivideEqual: 'DivideEqual',       // /=
    DoubleDivide: 'DoubleDivide',     // //
    DoubleDivideEqual: 'DoubleDivideEqual', // //=
    Asterisk: 'Asterisk',             // *
    AsteriskEqual: 'AsteriskEqual',   // *=
    Plus: 'Plus',                     // +
    PlusEqual: 'PlusEqual',           // +=
    DoublePlus: 'DoublePlus',         // ++
    Minus: 'Minus',                   // -
    MinusEqual: 'MinusEqual',         // -=
    DoubleMinus: 'DoubleMinus',       // --
    Percent: 'Percent',               // %
    PercentEqual: 'PercentEqual',     // %=
    DoubleLessThan: 'DoubleLessThan', // <<
    DoubleGreaterThan: 'DoubleGreaterThan', // >>
    Comma: 'Comma',                   // ,
    Dot: 'Dot',                       // .
    DoubleDot: 'DoubleDot',           // ..
    TripleDot: 'TripleDot',           // ...
    DoubleDotLess: 'DoubleDotLess',   // ..<
    OpenParen: 'OpenParen',           // (
    CloseParen: 'CloseParen',         // )
    OpenBrace: 'OpenBrace',           // {
    CloseBrace: 'CloseBrace',         // }
    OpenBracket: 'OpenBracket',       // [
    CloseBracket: 'CloseBracket',     // ]
    OpenInterpolatedBrace: 'OpenInterpolatedBrace',   // {
    CloseInterpolatedBrace: 'CloseInterpolatedBrace', // }
    Eof: 'Eof'
};

// Helper methods from TokenTypeExtensions.cs
export const TokenUtils = {
    hasText(type) {
        return this.toText(type) !== null;
    },

    toText(type) {
        switch (type) {
            case TokenType.CodeEnter: return "{{";
            case TokenType.LiquidTagEnter: return "{%";
            case TokenType.CodeExit: return "}}";
            case TokenType.LiquidTagExit: return "%}";
            case TokenType.SemiColon: return ";";
            case TokenType.Arroba: return "@";
            case TokenType.Caret: return "^";
            case TokenType.DoubleCaret: return "^^";
            case TokenType.Colon: return ":";
            case TokenType.Equal: return "=";
            case TokenType.VerticalBar: return "|";
            case TokenType.PipeGreater: return "|>";
            case TokenType.Exclamation: return "!";
            case TokenType.DoubleAmp: return "&&";
            case TokenType.DoubleVerticalBar: return "||";
            case TokenType.Amp: return "&";
            case TokenType.Question: return "?";
            case TokenType.QuestionDot: return "?.";
            case TokenType.DoubleQuestion: return "??";
            case TokenType.QuestionExclamation: return "?!";
            case TokenType.DoubleEqual: return "==";
            case TokenType.ExclamationEqual: return "!=";
            case TokenType.Less: return "<";
            case TokenType.Greater: return ">";
            case TokenType.LessEqual: return "<=";
            case TokenType.GreaterEqual: return ">=";
            case TokenType.Divide: return "/";
            case TokenType.DivideEqual: return "/=";
            case TokenType.DoubleDivide: return "//";
            case TokenType.DoubleDivideEqual: return "//=";
            case TokenType.Asterisk: return "*";
            case TokenType.AsteriskEqual: return "*=";
            case TokenType.Plus: return "+";
            case TokenType.PlusEqual: return "+=";
            case TokenType.Minus: return "-";
            case TokenType.MinusEqual: return "-=";
            case TokenType.DoublePlus: return "++";
            case TokenType.DoubleMinus: return "--";
            case TokenType.Percent: return "%";
            case TokenType.PercentEqual: return "%=";
            case TokenType.DoubleLessThan: return "<<";
            case TokenType.DoubleGreaterThan: return ">>";
            case TokenType.Comma: return ",";
            case TokenType.Dot: return ".";
            case TokenType.DoubleDot: return "..";
            case TokenType.TripleDot: return "...";
            case TokenType.DoubleDotLess: return "..<";
            case TokenType.OpenParen: return "(";
            case TokenType.CloseParen: return ")";
            case TokenType.OpenBrace: return "{";
            case TokenType.CloseBrace: return "}";
            case TokenType.OpenBracket: return "[";
            case TokenType.CloseBracket: return "]";
            case TokenType.OpenInterpolatedBrace: return "{";
            case TokenType.CloseInterpolatedBrace: return "}";
            default: return null;
        }
    },

    isStringToken(token) {
        return token === TokenType.String ||
            token === TokenType.InterpolatedString ||
            token === TokenType.BeginInterpolatedString ||
            token === TokenType.ContinuationInterpolatedString ||
            token === TokenType.EndingInterpolatedString;
    },

    isInterpolationStringToken(token) {
        return token === TokenType.InterpolatedString ||
            token === TokenType.BeginInterpolatedString ||
            token === TokenType.ContinuationInterpolatedString ||
            token === TokenType.EndingInterpolatedString;
    }
};