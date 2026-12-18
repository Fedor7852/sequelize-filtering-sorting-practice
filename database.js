const path = require('node:path');
const { Sequelize } = require('sequelize');

// Абсолютный путь не зависит от текущей рабочей директории запуска.
const storage = path.join(__dirname, 'practice.sqlite');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false,
});

module.exports = { sequelize, storage };
