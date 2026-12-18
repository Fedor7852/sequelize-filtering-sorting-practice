const { DataTypes } = require('sequelize');
const { sequelize } = require('./database');

const currentYear = new Date().getFullYear();

// ============================================================================
// Задания 1 и 5: User — Post (1:N)
// Единая модель пользователя используется в обоих заданиях, поэтому она
// содержит и email из задания 1, и isActive из задания 5.
// ============================================================================

const User = sequelize.define(
  'User',
  {
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Имя пользователя не может быть пустым' },
      },
    },
    email: {
      type: DataTypes.STRING(254),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: { msg: 'Некорректный адрес электронной почты' },
      },
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'users',
    timestamps: true,
  },
);

const Post = sequelize.define(
  'Post',
  {
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Заголовок поста не может быть пустым' },
      },
    },
    publishedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('draft', 'published', 'archived'),
      allowNull: false,
      defaultValue: 'draft',
    },
    // Дата создания нужна для сортировки в задании 5.
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'posts',
    timestamps: true,
  },
);

// ============================================================================
// Задание 2: Author — Book (1:N)
// ============================================================================

const Author = sequelize.define(
  'Author',
  {
    firstName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Имя автора не может быть пустым' },
      },
    },
    lastName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Фамилия автора не может быть пустой' },
      },
    },
    country: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Страна автора не может быть пустой' },
      },
    },
  },
  {
    tableName: 'authors',
    timestamps: true,
  },
);

const Book = sequelize.define(
  'Book',
  {
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Название книги не может быть пустым' },
      },
    },
    year: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1450], msg: 'Год издания не может быть раньше 1450' },
        max: {
          args: [currentYear + 1],
          msg: `Год издания не может быть позже ${currentYear + 1}`,
        },
      },
    },
    genre: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Жанр книги не может быть пустым' },
      },
    },
  },
  {
    tableName: 'books',
    timestamps: true,
  },
);

// ============================================================================
// Задание 3: Student — Course (N:M через Enrollment)
// ============================================================================

const Student = sequelize.define(
  'Student',
  {
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Имя студента не может быть пустым' },
      },
    },
    group: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Группа студента не может быть пустой' },
      },
    },
  },
  {
    tableName: 'students',
    timestamps: true,
  },
);

const Course = sequelize.define(
  'Course',
  {
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Название курса не может быть пустым' },
      },
    },
    credits: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'Курс должен иметь хотя бы 1 кредит' },
        max: { args: [10], msg: 'Кредитов не может быть больше 10' },
      },
    },
  },
  {
    tableName: 'courses',
    timestamps: true,
  },
);

// Соединительная модель хранит дополнительные поля самой записи на курс.
// Столбцы StudentId и CourseId добавит belongsToMany.
const Enrollment = sequelize.define(
  'Enrollment',
  {
    enrolledAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    grade: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: { args: [2], msg: 'Оценка не может быть ниже 2' },
        max: { args: [5], msg: 'Оценка не может быть выше 5' },
      },
    },
  },
  {
    tableName: 'enrollments',
    timestamps: true,
  },
);

// ============================================================================
// Задание 4: Order — Item (1:N)
// ============================================================================

const Order = sequelize.define(
  'Order',
  {
    number: {
      type: DataTypes.STRING(30),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'Номер заказа не может быть пустым' },
      },
    },
    status: {
      type: DataTypes.ENUM('new', 'paid', 'shipped'),
      allowNull: false,
      defaultValue: 'new',
    },
  },
  {
    tableName: 'orders',
    timestamps: true,
  },
);

const Item = sequelize.define(
  'Item',
  {
    productName: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Название товара не может быть пустым' },
      },
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        isInt: { msg: 'Количество должно быть целым числом' },
        min: { args: [1], msg: 'Количество не может быть меньше 1' },
      },
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'Цена не может быть отрицательной' },
      },
    },
  },
  {
    tableName: 'items',
    timestamps: true,
  },
);

// ============================================================================
// Ассоциации: для связей 1:N объявляем обе стороны.
// Внешний ключ создаётся в модели-ребёнке (belongsTo).
// ============================================================================

const postAuthorForeignKey = {
  name: 'authorId',
  allowNull: false,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
};

User.hasMany(Post, {
  as: 'posts',
  foreignKey: postAuthorForeignKey,
});

Post.belongsTo(User, {
  as: 'author',
  foreignKey: postAuthorForeignKey,
});

const bookAuthorForeignKey = {
  name: 'authorId',
  allowNull: false,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
};

Author.hasMany(Book, {
  as: 'books',
  foreignKey: bookAuthorForeignKey,
});

Book.belongsTo(Author, {
  as: 'author',
  foreignKey: bookAuthorForeignKey,
});

// Связь N:M. Enrollment — соединительная модель с полями enrolledAt и grade.
Student.belongsToMany(Course, {
  through: Enrollment,
  as: 'courses',
});

Course.belongsToMany(Student, {
  through: Enrollment,
  as: 'students',
});

const itemOrderForeignKey = {
  name: 'orderId',
  allowNull: false,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
};

Order.hasMany(Item, {
  as: 'items',
  foreignKey: itemOrderForeignKey,
});

Item.belongsTo(Order, {
  as: 'order',
  foreignKey: itemOrderForeignKey,
});

module.exports = {
  User,
  Post,
  Author,
  Book,
  Student,
  Course,
  Enrollment,
  Order,
  Item,
};
