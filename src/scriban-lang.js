import { ScribanKeywords, ScribanBuiltins } from './scriban-definitions.js';

export const conf = {
    comments: {
        lineComment: '#',
        blockComment: ['##', '##']
    },
    brackets: [
        ['{', '}', 'delimiter.curly'],
        ['[', ']', 'delimiter.square'],
        ['(', ')', 'delimiter.parenthesis']
    ],
    autoClosingPairs: [
        { open: '{', close: '}' },
        { open: '[', close: ']' },
        { open: '(', close: ')' },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
        { open: '`', close: '`' }
    ],
    surroundingPairs: [
        { open: '{', close: '}' },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
        { open: '`', close: '`' }
    ],
    folding: {
        markers: {
            start: /^\s*{{-?\s*(?:if|for|while|wrap|capture|case|func|tablerow)\b/,
            end: /^\s*{{-?\s*end\s*-?}}/
        }
    }
};

export const language = {
    defaultToken: '',
    tokenPostfix: '.scriban',
    ignoreCase: false,

    keywords: ScribanKeywords,
    builtins: ScribanBuiltins,

    // Synced with src/Scriban/Parsing/Lexer.cs operators
    operators: [
        '=', '??', '?!', '||', '&&', '|', '|>', '==', '!=', '<=', '>=',
        '+', '-', '*', '/', '//', '%', '!', '+=', '-=', '*=', '/=',
        '..', '..<', '<<', '>>', '^', '??', '?!'
    ],

    // Escape sequences for strings
    escapes: /\\(?:[abfnrtv\\"']|x[0-9A-Fa-f]{1,4}|u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8})/,

    tokenizer: {
        root: [
            // 1. Front Matter (+++ ... +++)
            // Must be at the start of the file ideally, but for highlighting we catch it anywhere at start of line
            [/^\s*\+\+\+/, { token: 'keyword.flow', next: '@frontmatter' }],

            // 2. Raw Text
            [/[^\{]+/, 'string.content'],

            // 3. Scriban Blocks {{ ... }}
            // Handle whitespace control {{- or {{~
            [/\{\{~?-?/, { token: 'delimiter.scriban', next: '@scriban_block' }],

            // 4. Liquid Blocks {% ... %}
            [/\{%-?/, { token: 'delimiter.liquid', next: '@liquid_block' }],

            // 5. Interpolated String Start
            [/\$"/, { token: 'string.quote', next: '@interpolated_string' }],
        ],

        frontmatter: [
            [/\+\+\+/, { token: 'keyword.flow', next: '@pop' }],
            [/[^\+]+/, 'comment.doc'], // Highlight frontmatter content as doc/comment
            [/./, 'comment.doc']
        ],

        // --- Scriban Block State ---
        scriban_block: [
            // Exit: }} or -}} or ~}}
            [/-?~?\}\}/, { token: 'delimiter.scriban', next: '@pop' }],
            { include: '@scriban_code' }
        ],

        // --- Liquid Block State ---
        liquid_block: [
            // Exit: %} or -%}
            [/-?%\}/, { token: 'delimiter.liquid', next: '@pop' }],
            { include: '@scriban_code' } // Reuse Scriban logic for inside content
        ],

        // --- Shared Code State ---
        scriban_code: [
            // Comments
            [/##/, 'comment', '@comment_multi'],
            [/#.*$/, 'comment'],

            // Local Variables ($var)
            [/\$[a-zA-Z0-9_]+/, 'variable.local'],
            [/\$\d+/, 'variable.local'], // Args $0, $1

            // Identifiers (Keywords, Builtins, Properties)
            [/[a-zA-Z_]\w*/, {
                cases: {
                    '@keywords': 'keyword',
                    '@builtins': 'predefined',
                    'true': 'keyword.json',
                    'false': 'keyword.json',
                    'null': 'keyword.json',
                    '@default': 'identifier'
                }
            }],

            // Whitespace
            { include: '@whitespace' },

            // Delimiters
            [/[{}()\[\]]/, '@brackets'],
            [/[.]/, 'delimiter'],

            // Pipes (Orange)
            [/[|]|\|>/, 'operator.pipe'],

            // Numbers (Hex, Binary, Float, Int)
            [/0x[0-9a-fA-F]+/, 'number.hex'],
            [/0b[01]+/, 'number.binary'],
            [/\d*\.\d+([eE][\-+]?\d+)?([fFdDmM])?/, 'number.float'],
            [/\d+/, 'number'],

            // Operators
            [/[=><!~?:&|+\-*\/\^%]+/, {
                cases: {
                    '@operators': 'operator',
                    '@default': ''
                }
            }],

            // Strings
            [/"/, { token: 'string.quote', next: '@string_double' }],
            [/'/, { token: 'string.quote', next: '@string_single' }],
            [/`/, { token: 'string.quote', next: '@string_verbatim' }], // Backticks
        ],

        comment_multi: [
            [/[^#]+/, 'comment'],
            [/##/, 'comment', '@pop'],
            [/#/, 'comment']
        ],

        string_double: [
            [/[^\\"]+/, 'string'],
            [/@escapes/, 'string.escape'],
            [/\\./, 'string.escape.invalid'],
            [/"/, { token: 'string.quote', next: '@pop' }]
        ],

        string_single: [
            [/[^\\']+/, 'string'],
            [/@escapes/, 'string.escape'],
            [/\\./, 'string.escape.invalid'],
            [/'/, { token: 'string.quote', next: '@pop' }]
        ],

        string_verbatim: [
            [/[^`]+/, 'string'],
            [/`/, { token: 'string.quote', next: '@pop' }]
        ],

        interpolated_string: [
            [/[^\\"{]+/, 'string'],
            [/@escapes/, 'string.escape'],
            [/\\./, 'string.escape.invalid'],
            [/\{/, { token: 'delimiter.scriban', next: '@interpolated_expression' }],
            [/"/, { token: 'string.quote', next: '@pop' }]
        ],

        interpolated_expression: [
            [/\}/, { token: 'delimiter.scriban', next: '@pop' }],
            { include: '@scriban_code' }
        ],

        whitespace: [
            [/[ \t\r\n]+/, 'white']
        ]
    }
};

export const theme = {
    base: 'vs-dark',
    inherit: true,
    rules: [
        { token: 'string.content', foreground: 'CCCCCC' },

        // Braces (Gold)
        { token: 'delimiter.scriban', foreground: 'FFD700', fontStyle: 'bold' },
        { token: 'delimiter.liquid', foreground: 'FFD700', fontStyle: 'bold' }, // Liquid same color

        // Keywords (Purple)
        { token: 'keyword', foreground: 'C586C0' },
        { token: 'keyword.flow', foreground: 'C586C0', fontStyle: 'bold' }, // Frontmatter +++
        { token: 'keyword.json', foreground: '569CD6' }, // true/false/null

        // Variables
        { token: 'variable.local', foreground: '4FC1FF' }, // Blue ($var)
        { token: 'identifier', foreground: '9CDCFE' }, // Light Blue (global)
        { token: 'predefined', foreground: '4EC9B0' }, // Teal (math, date)

        // Operators
        { token: 'operator.pipe', foreground: 'FFA500', fontStyle: 'bold' }, // Orange |
        { token: 'operator', foreground: 'D4D4D4' },

        // Literals
        { token: 'string', foreground: 'CE9178' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'number.hex', foreground: 'B5CEA8' },
        { token: 'comment', foreground: '6A9955' },
        { token: 'comment.doc', foreground: '608B4E' } // Frontmatter content
    ],
    colors: {
        'editor.background': '#1a1a1a',
    }
};