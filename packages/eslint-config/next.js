/** @type {import("eslint").Linter.Config} */
module.exports = {
  extends: ['./react.js'],
  plugins: ['@next/next'],
  rules: {
    '@next/next/no-html-link-for-pages': 'warn',
    '@next/next/no-img-element': 'warn',
  },
};
