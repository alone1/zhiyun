/** @type {import("eslint").Linter.Config} */
module.exports = {
  extends: ['./base.js'],
  plugins: ['react', 'react-hooks'],
  settings: {
    react: { version: '19.0' },
  },
  rules: {
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
    'react/jsx-uses-react': 'off',  // React 19 不需要
    'react/react-in-jsx-scope': 'off',
  },
};
