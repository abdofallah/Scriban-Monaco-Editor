// scriban-definitions.js

export const ScribanKeywords = [
    'func', 'end', 'if', 'else', 'elseif', 'for', 'break', 'continue',
    'in', 'while', 'capture', 'readonly', 'import', 'with',
    'wrap', 'include', 'ret', 'case', 'when', 'this', 'empty',
    'tablerow', 'do'
];

export const Types = {
    String: 'string',
    Number: 'number',
    Boolean: 'boolean',
    Array: 'array',
    Object: 'object',
    Date: 'date',
    TimeSpan: 'timespan',
    Function: 'function',
    Range: 'range',
    Any: 'any'
};

export const ScribanFunctions = {
    // --- Array Functions ---
    'array.add': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'value', type: [Types.Any] }],
        detail: 'array.add <list> <value>',
        doc: 'Adds a value to the input list.'
    },
    'array.add_range': {
        returnType: Types.Array,
        args: [{ name: 'list1', type: [Types.Array] }, { name: 'list2', type: [Types.Array] }],
        detail: 'array.add_range <list1> <list2>',
        doc: 'Concatenates two lists.'
    },
    'array.any': {
        returnType: Types.Boolean,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'function', type: [Types.Function] }, { name: 'args', type: [Types.Any], optional: true }],
        detail: 'array.any <list> <function> <args>?',
        doc: 'Returns true if any element satisfies the function.'
    },
    'array.compact': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }],
        detail: 'array.compact <list>',
        doc: 'Removes any null values from the input list.'
    },
    'array.concat': {
        returnType: Types.Array,
        args: [{ name: 'list1', type: [Types.Array] }, { name: 'list2', type: [Types.Array] }],
        detail: 'array.concat <list1> <list2>',
        doc: 'Concatenates two lists.'
    },
    'array.contains': {
        returnType: Types.Boolean,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'item', type: [Types.Any] }],
        detail: 'array.contains <list> <item>',
        doc: 'Returns true if list contains the specified item.'
    },
    'array.cycle': {
        returnType: Types.Any,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'group', type: [Types.String], optional: true }],
        detail: 'array.cycle <list> <group>?',
        doc: 'Loops through a group of strings and outputs them in order.'
    },
    'array.each': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'function', type: [Types.Function] }],
        detail: 'array.each <list> <function>',
        doc: 'Applies the specified function to each element.'
    },
    'array.filter': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'function', type: [Types.Function] }],
        detail: 'array.filter <list> <function>',
        doc: 'Filters the input list according to the function.'
    },
    'array.first': {
        returnType: Types.Any,
        args: [{ name: 'list', type: [Types.Array] }],
        detail: 'array.first <list>',
        doc: 'Returns the first element of the list.'
    },
    'array.insert_at': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'index', type: [Types.Number] }, { name: 'value', type: [Types.Any] }],
        detail: 'array.insert_at <list> <index> <value>',
        doc: 'Inserts a value at the specified index.'
    },
    'array.join': {
        returnType: Types.String,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'delimiter', type: [Types.String] }],
        detail: 'array.join <list> <delimiter>',
        doc: 'Joins elements of a list separated by a delimiter.'
    },
    'array.last': {
        returnType: Types.Any,
        args: [{ name: 'list', type: [Types.Array] }],
        detail: 'array.last <list>',
        doc: 'Returns the last element of the list.'
    },
    'array.limit': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'count', type: [Types.Number] }],
        detail: 'array.limit <list> <count>',
        doc: 'Returns a limited number of elements from the list.'
    },
    'array.map': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'member', type: [Types.String] }],
        detail: 'array.map <list> <member>',
        doc: 'Extracts the value of a member property from each element.'
    },
    'array.offset': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'index', type: [Types.Number] }],
        detail: 'array.offset <list> <index>',
        doc: 'Returns the remaining list after the specified offset.'
    },
    'array.remove_at': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'index', type: [Types.Number] }],
        detail: 'array.remove_at <list> <index>',
        doc: 'Removes an element at the specified index.'
    },
    'array.reverse': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }],
        detail: 'array.reverse <list>',
        doc: 'Reverses the input list.'
    },
    'array.size': {
        returnType: Types.Number,
        args: [{ name: 'list', type: [Types.Array] }],
        detail: 'array.size <list>',
        doc: 'Returns the number of elements in the list.'
    },
    'array.sort': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }, { name: 'member', type: [Types.String], optional: true }],
        detail: 'array.sort <list> <member>?',
        doc: 'Sorts the elements of the list.'
    },
    'array.uniq': {
        returnType: Types.Array,
        args: [{ name: 'list', type: [Types.Array] }],
        detail: 'array.uniq <list>',
        doc: 'Returns unique elements from the list.'
    },

    // --- Date Functions ---
    'date.now': {
        returnType: Types.Date,
        args: [],
        detail: 'date.now',
        doc: 'Returns current datetime.'
    },
    'date.add_days': {
        returnType: Types.Date,
        args: [{ name: 'date', type: [Types.Date, Types.String] }, { name: 'days', type: [Types.Number] }],
        detail: 'date.add_days <date> <days>',
        doc: 'Adds specified days to date.'
    },
    'date.add_months': {
        returnType: Types.Date,
        args: [{ name: 'date', type: [Types.Date, Types.String] }, { name: 'months', type: [Types.Number] }],
        detail: 'date.add_months <date> <months>',
        doc: 'Adds specified months to date.'
    },
    'date.add_years': {
        returnType: Types.Date,
        args: [{ name: 'date', type: [Types.Date, Types.String] }, { name: 'years', type: [Types.Number] }],
        detail: 'date.add_years <date> <years>',
        doc: 'Adds specified years to date.'
    },
    'date.add_hours': {
        returnType: Types.Date,
        args: [{ name: 'date', type: [Types.Date, Types.String] }, { name: 'hours', type: [Types.Number] }],
        detail: 'date.add_hours <date> <hours>',
        doc: 'Adds specified hours to date.'
    },
    'date.add_minutes': {
        returnType: Types.Date,
        args: [{ name: 'date', type: [Types.Date, Types.String] }, { name: 'minutes', type: [Types.Number] }],
        detail: 'date.add_minutes <date> <minutes>',
        doc: 'Adds specified minutes to date.'
    },
    'date.add_seconds': {
        returnType: Types.Date,
        args: [{ name: 'date', type: [Types.Date, Types.String] }, { name: 'seconds', type: [Types.Number] }],
        detail: 'date.add_seconds <date> <seconds>',
        doc: 'Adds specified seconds to date.'
    },
    'date.parse': {
        returnType: Types.Date,
        args: [{ name: 'text', type: [Types.String] }, { name: 'pattern', type: [Types.String], optional: true }, { name: 'culture', type: [Types.String], optional: true }],
        detail: 'date.parse <text> <pattern>? <culture>?',
        doc: 'Parses string to date object.'
    },
    'date.parse_to_string': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'output_pattern', type: [Types.String], optional: true }],
        detail: 'date.parse_to_string <text> <pattern>?',
        doc: 'Parses input string and formats it to a date string.'
    },
    'date.to_string': {
        returnType: Types.String,
        args: [{ name: 'date', type: [Types.Date] }, { name: 'pattern', type: [Types.String] }, { name: 'culture', type: [Types.String], optional: true }],
        detail: 'date.to_string <date> <pattern> <culture>?',
        doc: 'Formats date to string.'
    },

    // --- HTML Functions ---
    'html.strip': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'html.strip <text>',
        doc: 'Removes HTML tags from string.'
    },
    'html.escape': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'html.escape <text>',
        doc: 'Escapes HTML characters.'
    },
    'html.newline_to_br': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'html.newline_to_br <text>',
        doc: 'Inserts HTML line break before each newline.'
    },
    'html.url_encode': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'html.url_encode <text>',
        doc: 'Converts URL-unsafe characters to percent-encoded characters.'
    },
    'html.url_escape': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'html.url_escape <text>',
        doc: 'Replaces characters not allowed in URLs with escaped variants.'
    },

    // --- Math Functions ---
    'math.abs': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }],
        detail: 'math.abs <value>',
        doc: 'Returns the absolute value.'
    },
    'math.ceil': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }],
        detail: 'math.ceil <value>',
        doc: 'Returns the smallest integer greater than or equal to value.'
    },
    'math.divided_by': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }, { name: 'divisor', type: [Types.Number] }],
        detail: 'math.divided_by <value> <divisor>',
        doc: 'Divides value by divisor.'
    },
    'math.floor': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }],
        detail: 'math.floor <value>',
        doc: 'Returns the largest integer less than or equal to value.'
    },
    'math.format': {
        returnType: Types.String,
        args: [{ name: 'value', type: [Types.Number] }, { name: 'format', type: [Types.String] }],
        detail: 'math.format <value> <format>',
        doc: 'Formats a number using .NET format string.'
    },
    'math.is_number': {
        returnType: Types.Boolean,
        args: [{ name: 'value', type: [Types.Any] }],
        detail: 'math.is_number <value>',
        doc: 'Returns true if value is a number.'
    },
    'math.minus': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }, { name: 'with', type: [Types.Number] }],
        detail: 'math.minus <value> <with>',
        doc: 'Subtracts with from value.'
    },
    'math.modulo': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }, { name: 'with', type: [Types.Number] }],
        detail: 'math.modulo <value> <with>',
        doc: 'Calculates the modulus of value by with.'
    },
    'math.plus': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }, { name: 'with', type: [Types.Number] }],
        detail: 'math.plus <value> <with>',
        doc: 'Adds value and with.'
    },
    'math.random': {
        returnType: Types.Number,
        args: [{ name: 'min', type: [Types.Number] }, { name: 'max', type: [Types.Number] }],
        detail: 'math.random <min> <max>',
        doc: 'Returns a random number between min and max.'
    },
    'math.round': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }, { name: 'precision', type: [Types.Number], optional: true }],
        detail: 'math.round <value> <precision>?',
        doc: 'Rounds number to specified precision.'
    },
    'math.times': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Number] }, { name: 'with', type: [Types.Number] }],
        detail: 'math.times <value> <with>',
        doc: 'Multiplies value by with.'
    },
    'math.uuid': {
        returnType: Types.String,
        args: [],
        detail: 'math.uuid',
        doc: 'Creates a new UUID.'
    },

    // --- Object Functions ---
    'object.default': {
        returnType: Types.Any,
        args: [{ name: 'value', type: [Types.Any] }, { name: 'default', type: [Types.Any] }],
        detail: 'object.default <value> <default>',
        doc: 'Returns default if value is null or empty.'
    },
    'object.eval': {
        returnType: Types.Any,
        args: [{ name: 'value', type: [Types.String] }],
        detail: 'object.eval <value>',
        doc: 'Evaluates a string as a scriban expression.'
    },
    'object.from_json': {
        returnType: Types.Object,
        args: [{ name: 'json', type: [Types.String] }],
        detail: 'object.from_json <json>',
        doc: 'Converts JSON string to a scriban object.'
    },
    'object.has_key': {
        returnType: Types.Boolean,
        args: [{ name: 'value', type: [Types.Object] }, { name: 'key', type: [Types.String] }],
        detail: 'object.has_key <value> <key>',
        doc: 'Checks if object has the specified key.'
    },
    'object.has_value': {
        returnType: Types.Boolean,
        args: [{ name: 'value', type: [Types.Object] }, { name: 'key', type: [Types.String] }],
        detail: 'object.has_value <value> <key>',
        doc: 'Checks if object has a value for the specified key.'
    },
    'object.keys': {
        returnType: Types.Array,
        args: [{ name: 'value', type: [Types.Object] }],
        detail: 'object.keys <value>',
        doc: 'Gets the keys of the object.'
    },
    'object.kind': {
        returnType: Types.String,
        args: [{ name: 'value', type: [Types.Any] }],
        detail: 'object.kind <value>',
        doc: 'Returns detailed type of the input object.'
    },
    'object.size': {
        returnType: Types.Number,
        args: [{ name: 'value', type: [Types.Any] }],
        detail: 'object.size <value>',
        doc: 'Returns size/length of string, array or object.'
    },
    'object.to_json': {
        returnType: Types.String,
        args: [{ name: 'value', type: [Types.Any] }],
        detail: 'object.to_json <value>',
        doc: 'Converts value to JSON string.'
    },
    'object.typeof': {
        returnType: Types.String,
        args: [{ name: 'value', type: [Types.Any] }],
        detail: 'object.typeof <value>',
        doc: 'Returns type of the input object.'
    },
    'object.values': {
        returnType: Types.Array,
        args: [{ name: 'value', type: [Types.Object] }],
        detail: 'object.values <value>',
        doc: 'Gets the values of the object.'
    },

    // --- Regex Functions ---
    'regex.escape': {
        returnType: Types.String,
        args: [{ name: 'pattern', type: [Types.String] }],
        detail: 'regex.escape <pattern>',
        doc: 'Escapes metacharacters in a regex pattern.'
    },
    'regex.match': {
        returnType: Types.Array,
        args: [{ name: 'text', type: [Types.String] }, { name: 'pattern', type: [Types.String] }, { name: 'options', type: [Types.String], optional: true }],
        detail: 'regex.match <text> <pattern> <options>?',
        doc: 'Searches for a match and returns occurrence.'
    },
    'regex.matches': {
        returnType: Types.Array,
        args: [{ name: 'text', type: [Types.String] }, { name: 'pattern', type: [Types.String] }, { name: 'options', type: [Types.String], optional: true }],
        detail: 'regex.matches <text> <pattern> <options>?',
        doc: 'Searches for all matches.'
    },
    'regex.replace': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'pattern', type: [Types.String] }, { name: 'replace', type: [Types.String] }, { name: 'options', type: [Types.String], optional: true }],
        detail: 'regex.replace <text> <pattern> <replace> <options>?',
        doc: 'Replaces matches with a replacement string.'
    },
    'regex.split': {
        returnType: Types.Array,
        args: [{ name: 'text', type: [Types.String] }, { name: 'pattern', type: [Types.String] }, { name: 'options', type: [Types.String], optional: true }],
        detail: 'regex.split <text> <pattern> <options>?',
        doc: 'Splits string at positions defined by regex match.'
    },
    'regex.unescape': {
        returnType: Types.String,
        args: [{ name: 'pattern', type: [Types.String] }],
        detail: 'regex.unescape <pattern>',
        doc: 'Unescapes characters in the string.'
    },

    // --- String Functions ---
    'string.append': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'with', type: [Types.String, Types.Number] }],
        detail: 'string.append <text> <with>',
        doc: 'Concatenates two strings.'
    },
    'string.base64_decode': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.base64_decode <text>',
        doc: 'Decodes a Base64 string.'
    },
    'string.base64_encode': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.base64_encode <text>',
        doc: 'Encodes a string to Base64.'
    },
    'string.capitalize': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.capitalize <text>',
        doc: 'Converts first character to uppercase.'
    },
    'string.capitalizewords': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.capitalizewords <text>',
        doc: 'Converts first character of each word to uppercase.'
    },
    'string.contains': {
        returnType: Types.Boolean,
        args: [{ name: 'text', type: [Types.String] }, { name: 'value', type: [Types.String] }],
        detail: 'string.contains <text> <value>',
        doc: 'Returns true if text contains the value.'
    },
    'string.downcase': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.downcase <text>',
        doc: 'Converts string to lowercase.'
    },
    'string.empty': {
        returnType: Types.Boolean,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.empty <text>',
        doc: 'Returns true if string is empty.'
    },
    'string.ends_with': {
        returnType: Types.Boolean,
        args: [{ name: 'text', type: [Types.String] }, { name: 'value', type: [Types.String] }],
        detail: 'string.ends_with <text> <value>',
        doc: 'Returns true if text ends with value.'
    },
    'string.escape': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.escape <text>',
        doc: 'Escapes a string with escape characters.'
    },
    'string.handleize': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.handleize <text>',
        doc: 'Returns a URL-friendly handle.'
    },
    'string.index_of': {
        returnType: Types.Number,
        args: [{ name: 'text', type: [Types.String] }, { name: 'search', type: [Types.String] }],
        detail: 'string.index_of <text> <search>',
        doc: 'Returns index of first occurrence.'
    },
    'string.literal': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.literal <text>',
        doc: 'Returns a string literal enclosed with double quotes.'
    },
    'string.lstrip': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.lstrip <text>',
        doc: 'Removes whitespace on the left.'
    },
    'string.md5': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.md5 <text>',
        doc: 'Computes MD5 hash.'
    },
    'string.pad_left': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'width', type: [Types.Number] }],
        detail: 'string.pad_left <text> <width>',
        doc: 'Pads string with leading spaces.'
    },
    'string.pad_right': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'width', type: [Types.Number] }],
        detail: 'string.pad_right <text> <width>',
        doc: 'Pads string with trailing spaces.'
    },
    'string.pluralize': {
        returnType: Types.String,
        args: [{ name: 'number', type: [Types.Number] }, { name: 'singular', type: [Types.String] }, { name: 'plural', type: [Types.String] }],
        detail: 'string.pluralize <number> <singular> <plural>',
        doc: 'Outputs singular or plural version based on number.'
    },
    'string.prepend': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'by', type: [Types.String] }],
        detail: 'string.prepend <text> <by>',
        doc: 'Prepends a string.'
    },
    'string.remove': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'remove', type: [Types.String] }],
        detail: 'string.remove <text> <remove>',
        doc: 'Removes all occurrences of a substring.'
    },
    'string.remove_first': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'remove', type: [Types.String] }],
        detail: 'string.remove_first <text> <remove>',
        doc: 'Removes first occurrence of a substring.'
    },
    'string.remove_last': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'remove', type: [Types.String] }],
        detail: 'string.remove_last <text> <remove>',
        doc: 'Removes last occurrence of a substring.'
    },
    'string.replace': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'match', type: [Types.String] }, { name: 'replace', type: [Types.String] }],
        detail: 'string.replace <text> <match> <replace>',
        doc: 'Replaces all occurrences of a string.'
    },
    'string.replace_first': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'match', type: [Types.String] }, { name: 'replace', type: [Types.String] }],
        detail: 'string.replace_first <text> <match> <replace>',
        doc: 'Replaces first occurrence of a string.'
    },
    'string.rstrip': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.rstrip <text>',
        doc: 'Removes whitespace on the right.'
    },
    'string.sha1': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.sha1 <text>',
        doc: 'Computes SHA1 hash.'
    },
    'string.sha256': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.sha256 <text>',
        doc: 'Computes SHA256 hash.'
    },
    'string.size': {
        returnType: Types.Number,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.size <text>',
        doc: 'Returns the length of the string.'
    },
    'string.slice': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'start', type: [Types.Number] }, { name: 'length', type: [Types.Number], optional: true }],
        detail: 'string.slice <text> <start> <length>?',
        doc: 'Extracts a substring.'
    },
    'string.slice1': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'start', type: [Types.Number] }, { name: 'length', type: [Types.Number], optional: true }],
        detail: 'string.slice1 <text> <start> <length>?',
        doc: 'Extracts a substring (1-based length default).'
    },
    'string.split': {
        returnType: Types.Array,
        args: [{ name: 'text', type: [Types.String] }, { name: 'match', type: [Types.String] }],
        detail: 'string.split <text> <match>',
        doc: 'Splits string into array by delimiter.'
    },
    'string.starts_with': {
        returnType: Types.Boolean,
        args: [{ name: 'text', type: [Types.String] }, { name: 'value', type: [Types.String] }],
        detail: 'string.starts_with <text> <value>',
        doc: 'Returns true if text starts with value.'
    },
    'string.strip': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.strip <text>',
        doc: 'Removes whitespace from both ends.'
    },
    'string.strip_newlines': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.strip_newlines <text>',
        doc: 'Removes line breaks from string.'
    },
    'string.to_double': {
        returnType: Types.Number,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.to_double <text>',
        doc: 'Converts string to double.'
    },
    'string.to_float': {
        returnType: Types.Number,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.to_float <text>',
        doc: 'Converts string to float.'
    },
    'string.to_int': {
        returnType: Types.Number,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.to_int <text>',
        doc: 'Converts string to integer.'
    },
    'string.truncate': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'length', type: [Types.Number] }, { name: 'ellipsis', type: [Types.String], optional: true }],
        detail: 'string.truncate <text> <length> <ellipsis>?',
        doc: 'Truncates string to specified length.'
    },
    'string.truncatewords': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }, { name: 'count', type: [Types.Number] }, { name: 'ellipsis', type: [Types.String], optional: true }],
        detail: 'string.truncatewords <text> <count> <ellipsis>?',
        doc: 'Truncates string to specified word count.'
    },
    'string.upcase': {
        returnType: Types.String,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.upcase <text>',
        doc: 'Converts string to uppercase.'
    },
    'string.whitespace': {
        returnType: Types.Boolean,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'string.whitespace <text>',
        doc: 'Returns true if string contains only whitespace.'
    },

    // --- TimeSpan Functions ---
    'timespan.from_days': {
        returnType: Types.TimeSpan,
        args: [{ name: 'days', type: [Types.Number] }],
        detail: 'timespan.from_days <days>',
        doc: 'Creates timespan from days.'
    },
    'timespan.from_hours': {
        returnType: Types.TimeSpan,
        args: [{ name: 'hours', type: [Types.Number] }],
        detail: 'timespan.from_hours <hours>',
        doc: 'Creates timespan from hours.'
    },
    'timespan.from_minutes': {
        returnType: Types.TimeSpan,
        args: [{ name: 'minutes', type: [Types.Number] }],
        detail: 'timespan.from_minutes <minutes>',
        doc: 'Creates timespan from minutes.'
    },
    'timespan.from_seconds': {
        returnType: Types.TimeSpan,
        args: [{ name: 'seconds', type: [Types.Number] }],
        detail: 'timespan.from_seconds <seconds>',
        doc: 'Creates timespan from seconds.'
    },
    'timespan.parse': {
        returnType: Types.TimeSpan,
        args: [{ name: 'text', type: [Types.String] }],
        detail: 'timespan.parse <text>',
        doc: 'Parses timespan from string.'
    }
};

export const ScribanBuiltins = [...new Set(Object.keys(ScribanFunctions).map(k => k.split('.')[0]))];