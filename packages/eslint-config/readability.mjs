const declarations = ['const', 'let', 'var'];
const controlFlow = ['if', 'for', 'while', 'do', 'switch', 'try'];

export const readabilityRules = {
  'padding-line-between-statements': [
    'warn',
    { blankLine: 'always', prev: declarations, next: '*' },
    { blankLine: 'any', prev: declarations, next: declarations },
    { blankLine: 'always', prev: '*', next: [...controlFlow, 'return'] },
    { blankLine: 'always', prev: controlFlow, next: '*' },
  ],
};
