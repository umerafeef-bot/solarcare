// Compare the key paths of en.ts and ur.ts object literals using the TypeScript parser.
import ts from 'typescript';
import { readFileSync } from 'node:fs';

function flatten(file, varName) {
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const out = new Map();
  const visit = (node, prefix) => {
    if (ts.isVariableDeclaration(node) && node.name.getText() === varName && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
      walk(node.initializer, '');
    }
  };
  const walk = (obj, prefix) => {
    for (const prop of obj.properties) {
      if (!ts.isPropertyAssignment(prop)) continue;
      const key = ts.isStringLiteral(prop.name) || ts.isIdentifier(prop.name) || ts.isNumericLiteral(prop.name) ? prop.name.text : prop.name.getText();
      const path = prefix ? `${prefix}.${key}` : key;
      const init = prop.initializer;
      if (ts.isObjectLiteralExpression(init)) walk(init, path);
      else if (ts.isArrayLiteralExpression(init)) {
        out.set(path, 'array');
        init.elements.forEach((el, i) => {
          if (ts.isObjectLiteralExpression(el)) walk(el, `${path}[${i}]`);
        });
      } else out.set(path, 'scalar');
    }
  };
  const visitAll = (node) => { visit(node); ts.forEachChild(node, visitAll); };
  visitAll(src);
  return out;
}

const en = flatten('lib/i18n/en.ts', 'en');
const ur = flatten('lib/i18n/ur.ts', 'ur');
const extra = [...ur.keys()].filter((k) => !en.has(k));
const missing = [...en.keys()].filter((k) => !ur.has(k));
console.log('en keys', en.size, 'ur keys', ur.size);
console.log('extra in ur:', extra.length); extra.forEach((k) => console.log('  +', k));
console.log('missing in ur:', missing.length); missing.forEach((k) => console.log('  -', k));
