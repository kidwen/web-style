# Common components

Import CodeHighlightComponent from @kidwen/components and add it to the consuming component's imports.

Usage: <lib-code-highlight [code]="code" language="typescript" lineNumbers />

No third-party highlighting dependency. The internal tokenizer provides basic
highlighting for HTML/XML, CSS/SCSS, JavaScript/TypeScript and JSON.
Aliases: html, xml, css, scss, javascript, js, typescript, ts, json.
Omitting language uses basic detection; explicit language is recommended.
Unsupported languages render escaped plain text. lineNumbers defaults to false.
Source is tokenized as a whole to preserve multiline comments and strings.
All source text is escaped before rendering; Angular also sanitizes the HTML.
Styles are isolated inside a shadow root.

HTML tags distinguish names, attributes and quoted values. TypeScript highlights
types, functions and balanced template string expressions. CSS supports custom
properties, functions, signed values and units.

This is a lightweight highlighter, not a full language parser. Nested languages
in HTML do not receive separate highlighting.
Extend the grammar rules in code-highlight.utils.ts to support further syntax.

Build: npm run build:components.
