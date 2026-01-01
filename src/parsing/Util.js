// parsing/Util.js
export class Util {
    static isHex(c) {
        if (!c) return false;
        const code = c.charCodeAt(0);
        return (code >= 48 && code <= 57) || // 0-9
            (code >= 97 && code <= 102) || // a-f
            (code >= 65 && code <= 70);    // A-F
    }

    static hexToInt(c) {
        if (!c) return 0;
        const code = c.charCodeAt(0);
        if (code >= 48 && code <= 57) return code - 48;
        if (code >= 97 && code <= 102) return code - 97 + 10;
        if (code >= 65 && code <= 70) return code - 65 + 10;
        return 0;
    }
}