interface Rule {
    pattern: RegExp;
    token: string;
    render?: (text: string) => string;
}

const common: Array<Rule> = [
    { pattern: /\/\*[\s\S]*?(?:\*\/|$)/y, token: 'comment' },
    { pattern: /\/\/[^\r\n]*/y, token: 'comment' },
    {
        pattern:
            /"(?:\\[\s\S]|[^"\\])*(?:"|$)|'(?:\\[\s\S]|[^'\\])*(?:'|$)|\x60(?:\\[\s\S]|[^\x60\\])*(?:\x60|$)/y,
        token: 'string',
    },
];
const script: Array<Rule> = [
    ...common.map(rule =>
        rule.token === 'string' ? { ...rule, render: highlightString } : rule,
    ),
    {
        pattern:
            /\b(?:abstract|as|async|await|break|case|catch|class|const|continue|declare|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|let|new|of|private|protected|public|readonly|return|set|static|super|switch|throw|try|type|typeof|var|void|while|yield)(?![\w$])/y,
        token: 'keyword',
    },
    { pattern: /\b(?:true|false|null|undefined)(?![\w$])/y, token: 'literal' },
    {
        pattern:
            /\b(?:any|boolean|never|number|object|string|unknown)(?![\w$])/y,
        token: 'type',
    },
    { pattern: /@[A-Za-z_$][\w$]*/y, token: 'meta' },
    {
        pattern:
            /(?:\b0[xX][\da-fA-F_]+n?|\b0[bB][01_]+n?|\b0[oO][0-7_]+n?|(?:\b\d[\d_]*(?:\.\d[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?n?)/y,
        token: 'number',
    },
    { pattern: /[A-Z][\w$]*/y, token: 'type' },
    {
        pattern: /[A-Za-z_$][\w$]*(?=\s*(?:<[^<>\r\n]*>)?\s*\()/y,
        token: 'function',
    },
    { pattern: /[A-Za-z_$][\w$]*(?=\s*:)/y, token: 'attribute' },
    {
        pattern: /=>|===?|!==?|&&|\|\||\?\?|\?\.|[+*%=!<>~&|^/-]/y,
        token: 'operator',
    },
    // Consume whole identifiers so keyword rules never match inside names.
    { pattern: /[A-Za-z_$][\w$]*/y, token: '' },
];
const css: Array<Rule> = [
    common[0],
    common[2],
    { pattern: /@[\w-]+/y, token: 'meta' },
    { pattern: /--[\w-]+|\$[\w-]+/y, token: 'variable' },
    { pattern: /!important\b/y, token: 'keyword' },
    { pattern: /[\w-]+(?=\()/y, token: 'function' },
    { pattern: /[\w-]+(?=\s*:)/y, token: 'attribute' },
    {
        pattern:
            /#[\da-fA-F]{3,8}\b|[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:%|[a-z]+)?/y,
        token: 'number',
    },
    { pattern: /[.#][\w-]+|&/y, token: 'selector' },
    { pattern: /[\w-]+/y, token: '' },
];
const json: Array<Rule> = [
    { pattern: /"(?:\\[\s\S]|[^"\\])*(?:"|$)(?=\s*:)/y, token: 'attribute' },
    common[2],
    { pattern: /\b(?:true|false|null)\b/y, token: 'literal' },
    {
        pattern: /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y,
        token: 'number',
    },
];
const html: Array<Rule> = [
    { pattern: /<!--[\s\S]*?(?:-->|$)/y, token: 'comment' },
    { pattern: /<![\s\S]*?>/y, token: 'meta' },
    {
        pattern: /<\/?[A-Za-z][\w:.-]*(?:"[^"]*"|'[^']*'|[^'">])*\/?>/y,
        token: 'tag',
        render: highlightTag,
    },
    { pattern: /&(?:#\d+|#x[\da-fA-F]+|[A-Za-z]+);/y, token: 'literal' },
];
const grammars: Record<string, Array<Rule>> = {
    javascript: script,
    js: script,
    typescript: script,
    ts: script,
    css,
    scss: css,
    json,
    html,
    xml: html,
};

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function token(name: string, text: string): string {
    return `<span class="token-${name}">${escapeHtml(text)}</span>`;
}

/** Tag names, binding attributes, punctuation and quoted values get separate colors. */
function highlightTag(text: string): string {
    const parts = /(<\/?)([\w:.-]+)|("[^"]*"|'[^']*')|([^\s=<>/]+)|(=|\/?>)/g;
    let offset = 0;
    const output: Array<string> = [];
    for (let match = parts.exec(text); match; match = parts.exec(text)) {
        const index = match.index ?? 0;
        output.push(escapeHtml(text.slice(offset, index)));
        if (match[1]) {
            output.push(token('punctuation', match[1]), token('tag', match[2]));
        } else {
            output.push(
                token(
                    match[3]
                        ? 'string'
                        : match[4]
                          ? 'attribute'
                          : 'punctuation',
                    match[0],
                ),
            );
        }
        offset = index + match[0].length;
    }
    output.push(escapeHtml(text.slice(offset)));
    return output.join('');
}

/** Preserve string coloring while highlighting balanced template expressions. */
function highlightString(text: string): string {
    if (!text.startsWith(String.fromCharCode(96))) {
        return token('string', text);
    }
    const output: Array<string> = [];
    let start = 0;
    let offset = 1;
    while (offset < text.length) {
        if (text[offset] === '\\') {
            offset += 2;
            continue;
        }
        if (text.slice(offset, offset + 2) !== '$' + '{') {
            offset += 1;
            continue;
        }
        let end = offset + 2;
        let depth = 1;
        while (end < text.length && depth > 0) {
            // Quoted strings and comments can contain braces.
            let skipped = false;
            for (const rule of common) {
                rule.pattern.lastIndex = end;
                const match = rule.pattern.exec(text);
                if (match) {
                    end += match[0].length;
                    skipped = true;
                    break;
                }
            }
            if (skipped) {
                continue;
            }
            if (text[end] === '{') {
                depth += 1;
            }
            if (text[end] === '}') {
                depth -= 1;
            }
            end += 1;
        }
        if (depth !== 0) {
            break;
        }
        output.push(
            token('string', text.slice(start, offset)),
            token('punctuation', '$' + '{'),
        );
        output.push(
            highlightCode(text.slice(offset + 2, end - 1), 'typescript'),
            token('punctuation', '}'),
        );
        offset = end;
        start = end;
    }
    output.push(token('string', text.slice(start)));
    return output.join('');
}

/** Basic detection for the demo languages; explicit language is more reliable. */
function detectLanguage(code: string): string {
    const trimmed = code.replace(/^\s*\/\*[\s\S]*?\*\//, '').trim();
    if (trimmed.startsWith('<')) {
        return 'html';
    }
    if (/^[[{]/.test(trimmed)) {
        try {
            JSON.parse(trimmed);
            return 'json';
        } catch {
            /* Try the next grammar. */
        }
    }
    if (
        /\b(?:const|let|function|class|interface|import|export|return)\b|=>/.test(
            code,
        )
    ) {
        return 'typescript';
    }
    if (/[{}]/.test(code) && /[\w-]+\s*:\s*[^;{}]+;/.test(code)) {
        return 'css';
    }
    return 'typescript';
}

/** Matches source tokens once, then escapes all text before adding markup. */
export function highlightCode(code: string, language = ''): string {
    const name = language.trim().toLowerCase() || detectLanguage(code);
    const rules = Object.prototype.hasOwnProperty.call(grammars, name)
        ? grammars[name]
        : undefined;
    if (!rules) {
        return escapeHtml(code);
    }
    const output: Array<string> = [];
    let plainStart = 0;
    let offset = 0;
    while (offset < code.length) {
        let matched = false;
        for (const rule of rules) {
            rule.pattern.lastIndex = offset;
            const match = rule.pattern.exec(code);
            if (!match) {
                continue;
            }
            const text = match[0];
            if (rule.token) {
                output.push(escapeHtml(code.slice(plainStart, offset)));
                plainStart = offset + text.length;
                output.push(
                    rule.render ? rule.render(text) : token(rule.token, text),
                );
            }
            offset += text.length;
            matched = true;
            break;
        }
        if (!matched) {
            offset += 1;
        }
    }
    output.push(escapeHtml(code.slice(plainStart)));
    return output.join('');
}
