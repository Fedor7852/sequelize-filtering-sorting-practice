const { sequelize, storage } = require('./database');
const {
  User,
  Post,
  Author,
  Book,
  Student,
  Course,
  Enrollment,
  Order,
  Item,
} = require('./models');
const {
  getUsersWithRecentPosts,
  getAllAuthorsIncludingEmpty,
  getStudentsInAdvancedCourses,
  getOrdersWithBulkItems,
  getActiveUsersWithPublishedPosts,
} = require('./queries');

const priceFormat = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
});

function formatDateTime(value) {
  return `${new Date(value).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

function printTaskHeader(number, title, queryDescription) {
  console.log(`\n${'='.repeat(88)}`);
  console.log(`ЗАДАНИЕ ${number}. ${title}`);
  console.log(`Запрос: ${queryDescription}`);
  console.log('='.repeat(88));
}

// ----------------------------------------------------------------------------
// Тестовые данные для всех пяти заданий.
// ----------------------------------------------------------------------------

const usersData = [
  {
    name: 'Мария Иванова',
    email: 'maria.ivanova@example.com',
    isActive: true,
  },
  {
    name: 'Дмитрий Орлов',
    email: 'dmitry.orlov@example.com',
    isActive: true,
  },
  {
    name: 'Елена Соколова',
    email: 'elena.sokolova@example.com',
    isActive: false,
  },
  {
    name: 'Алексей Смирнов',
    email: 'alexey.smirnov@example.com',
    isActive: true,
  },
];

// publishedAt — дата публикации (или планируемой публикации),
// createdAt — дата создания записи в блоге.
// У Дмитрия постов намеренно нет.
const postsData = [
  {
    authorEmail: 'maria.ivanova@example.com',
    title: 'Архитектура SQLite',
    publishedAt: '2023-11-10T09:15:00.000Z',
    createdAt: '2023-11-10T09:15:00.000Z',
    status: 'published',
  },
  {
    authorEmail: 'alexey.smirnov@example.com',
    title: 'Обзор ORM-библиотек',
    publishedAt: '2024-03-15T12:30:00.000Z',
    createdAt: '2024-03-15T12:30:00.000Z',
    status: 'archived',
  },
  {
    authorEmail: 'elena.sokolova@example.com',
    title: 'Как проходят код-ревью',
    publishedAt: '2024-04-10T15:00:00.000Z',
    createdAt: '2024-04-10T15:00:00.000Z',
    status: 'published',
  },
  {
    authorEmail: 'alexey.smirnov@example.com',
    title: 'Чистый код на практике',
    publishedAt: '2024-05-20T09:00:00.000Z',
    createdAt: '2024-05-20T09:00:00.000Z',
    status: 'published',
  },
  {
    authorEmail: 'maria.ivanova@example.com',
    title: 'Sequelize: первые шаги',
    publishedAt: '2024-02-14T11:00:00.000Z',
    createdAt: '2024-02-14T11:00:00.000Z',
    status: 'published',
  },
  {
    authorEmail: 'alexey.smirnov@example.com',
    title: 'Как я начинал в Node.js',
    publishedAt: '2022-08-12T08:00:00.000Z',
    createdAt: '2022-08-12T08:00:00.000Z',
    status: 'published',
  },
  {
    authorEmail: 'maria.ivanova@example.com',
    title: 'Заметки о рефакторинге',
    publishedAt: '2022-10-05T16:00:00.000Z',
    createdAt: '2022-10-05T16:00:00.000Z',
    status: 'archived',
  },
];

const authorsData = [
  { firstName: 'Лев', lastName: 'Толстой', country: 'Россия' },
  { firstName: 'Иван', lastName: 'Волков', country: 'Россия' },
  { firstName: 'Александр', lastName: 'Пушкин', country: 'Россия' },
];

// У Ивана Волкова намеренно нет книг. Остальные данные — демонстрационный
// пример каталога, а не полная библиография авторов.
const booksData = [
  {
    authorLastName: 'Толстой',
    title: 'Война и мир',
    year: 1869,
    genre: 'роман-эпопея',
  },
  {
    authorLastName: 'Пушкин',
    title: 'Евгений Онегин',
    year: 1833,
    genre: 'роман в стихах',
  },
  {
    authorLastName: 'Толстой',
    title: 'Анна Каренина',
    year: 1878,
    genre: 'роман',
  },
  {
    authorLastName: 'Пушкин',
    title: 'Капитанская дочка',
    year: 1836,
    genre: 'исторический роман',
  },
];

const studentsData = [
  { name: 'Виктория Лебедева', group: 'ИС-31' },
  { name: 'Борис Крылов', group: 'ПМ-22' },
  { name: 'Анна Белова', group: 'ИС-21' },
];

const coursesData = [
  { title: 'История', credits: 2 },
  { title: 'Математический анализ', credits: 5 },
  { title: 'Философия', credits: 2 },
  { title: 'Базы данных', credits: 4 },
  { title: 'Алгоритмы и структуры данных', credits: 5 },
];

// Записи на курсы с дополнительными полями соединительной модели.
const enrollmentsData = [
  {
    studentName: 'Виктория Лебедева',
    courseTitle: 'Базы данных',
    enrolledAt: '2023-09-01T09:00:00.000Z',
    grade: 5,
  },
  {
    studentName: 'Виктория Лебедева',
    courseTitle: 'История',
    enrolledAt: '2023-09-01T09:00:00.000Z',
    grade: 4,
  },
  {
    studentName: 'Виктория Лебедева',
    courseTitle: 'Алгоритмы и структуры данных',
    enrolledAt: '2023-09-02T09:00:00.000Z',
    grade: 5,
  },
  {
    studentName: 'Борис Крылов',
    courseTitle: 'История',
    enrolledAt: '2023-09-01T10:00:00.000Z',
    grade: 3,
  },
  {
    studentName: 'Борис Крылов',
    courseTitle: 'Философия',
    enrolledAt: '2023-09-01T10:00:00.000Z',
    grade: 4,
  },
  {
    studentName: 'Анна Белова',
    courseTitle: 'Математический анализ',
    enrolledAt: '2023-09-01T11:00:00.000Z',
    grade: 5,
  },
  {
    studentName: 'Анна Белова',
    courseTitle: 'История',
    enrolledAt: '2023-09-01T11:00:00.000Z',
    grade: 4,
  },
  {
    studentName: 'Анна Белова',
    courseTitle: 'Базы данных',
    enrolledAt: '2023-09-02T11:00:00.000Z',
    grade: 4,
  },
];

const ordersData = [
  {
    number: 'ORD-1002',
    status: 'new',
    createdAt: '2024-05-18T14:30:00.000Z',
  },
  {
    number: 'ORD-1001',
    status: 'paid',
    createdAt: '2024-03-10T09:00:00.000Z',
  },
  {
    number: 'ORD-1003',
    status: 'shipped',
    createdAt: '2024-04-22T11:15:00.000Z',
  },
];

const itemsData = [
  // ORD-1001: подходящие позиции — монитор и клавиатура.
  {
    orderNumber: 'ORD-1001',
    productName: 'Ноутбук',
    quantity: 1,
    price: 89990.0,
  },
  {
    orderNumber: 'ORD-1001',
    productName: 'Клавиатура',
    quantity: 4,
    price: 3490.0,
  },
  {
    orderNumber: 'ORD-1001',
    productName: 'Монитор 27"',
    quantity: 3,
    price: 24990.5,
  },
  // ORD-1002: все товары имеют quantity <= 2, поэтому заказ не попадёт в задание 4.
  {
    orderNumber: 'ORD-1002',
    productName: 'Мышь',
    quantity: 1,
    price: 1990.0,
  },
  {
    orderNumber: 'ORD-1002',
    productName: 'Коврик для мыши',
    quantity: 2,
    price: 590.0,
  },
  {
    orderNumber: 'ORD-1002',
    productName: 'Кабель HDMI',
    quantity: 2,
    price: 790.0,
  },
  // ORD-1003: подходящие позиции — принтер и бумага.
  {
    orderNumber: 'ORD-1003',
    productName: 'Бумага А4',
    quantity: 10,
    price: 349.9,
  },
  {
    orderNumber: 'ORD-1003',
    productName: 'Картридж',
    quantity: 2,
    price: 6900.0,
  },
  {
    orderNumber: 'ORD-1003',
    productName: 'Принтер',
    quantity: 3,
    price: 18990.0,
  },
];

async function seedDatabase() {
  const users = await User.bulkCreate(usersData);
  const userIdByEmail = new Map(users.map((user) => [user.email, user.id]));

  const posts = await Post.bulkCreate(
    postsData.map(({ authorEmail, ...fields }) => ({
      ...fields,
      authorId: userIdByEmail.get(authorEmail),
    })),
  );

  const authors = await Author.bulkCreate(authorsData);
  const authorIdByLastName = new Map(
    authors.map((author) => [author.lastName, author.id]),
  );

  const books = await Book.bulkCreate(
    booksData.map(({ authorLastName, ...fields }) => ({
      ...fields,
      authorId: authorIdByLastName.get(authorLastName),
    })),
  );

  const students = await Student.bulkCreate(studentsData);
  const studentIdByName = new Map(
    students.map((student) => [student.name, student.id]),
  );

  const courses = await Course.bulkCreate(coursesData);
  const courseIdByTitle = new Map(
    courses.map((course) => [course.title, course.id]),
  );

  // belongsToMany добавил в Enrollment внешние ключи StudentId и CourseId.
  const enrollments = await Enrollment.bulkCreate(
    enrollmentsData.map(
      ({ studentName, courseTitle, enrolledAt, grade }) => ({
        StudentId: studentIdByName.get(studentName),
        CourseId: courseIdByTitle.get(courseTitle),
        enrolledAt,
        grade,
      }),
    ),
  );

  const orders = await Order.bulkCreate(ordersData);
  const orderIdByNumber = new Map(
    orders.map((order) => [order.number, order.id]),
  );

  const items = await Item.bulkCreate(
    itemsData.map(({ orderNumber, ...fields }) => ({
      ...fields,
      orderId: orderIdByNumber.get(orderNumber),
    })),
  );

  return {
    users: users.length,
    posts: posts.length,
    authors: authors.length,
    books: books.length,
    students: students.length,
    courses: courses.length,
    enrollments: enrollments.length,
    orders: orders.length,
    items: items.length,
  };
}

// ----------------------------------------------------------------------------
// Вывод результатов в читаемом виде.
// ----------------------------------------------------------------------------

function printUsersWithRecentPosts(users) {
  console.log(`Найдено пользователей: ${users.length}`);

  for (const user of users) {
    console.log(
      `\n${user.name} <${user.email}> — подходящих постов: ${user.posts.length}`,
    );
    for (const post of user.posts) {
      console.log(
        `  • ${formatDateTime(post.publishedAt)} | ${post.title} (статус: ${post.status})`,
      );
    }
  }
}

function printAuthorsWithBooks(authors) {
  console.log(`Найдено авторов: ${authors.length}`);

  for (const author of authors) {
    console.log(
      `\n${author.lastName} ${author.firstName} (${author.country}) — книг: ${author.books.length}`,
    );

    if (author.books.length === 0) {
      console.log('  (книг нет; author.books = [])');
      continue;
    }

    for (const book of author.books) {
      console.log(`  • «${book.title}» — ${book.year} г., ${book.genre}`);
    }
  }
}

function printStudentsWithAdvancedCourses(students) {
  console.log(`Найдено студентов: ${students.length}`);

  for (const student of students) {
    console.log(
      `\n${student.name} (группа ${student.group}) — курсов с credits > 3: ${student.courses.length}`,
    );
    for (const course of student.courses) {
      console.log(`  • ${course.title} — кредитов: ${course.credits}`);
    }
  }
}

function printOrdersWithBulkItems(orders) {
  console.log(`Найдено заказов: ${orders.length}`);

  for (const order of orders) {
    console.log(
      `\n${order.number} | статус: ${order.status} | создан: ${formatDateTime(order.createdAt)} | товаров с quantity > 2: ${order.items.length}`,
    );
    for (const item of order.items) {
      console.log(
        `  • ${item.productName} — количество: ${item.quantity}, цена: ${priceFormat.format(Number(item.price))}`,
      );
    }
  }
}

function printActiveUsersWithPublishedPosts(users) {
  console.log(`Найдено пользователей: ${users.length}`);

  for (const user of users) {
    console.log(
      `\n${user.name} <${user.email}> — опубликованных постов: ${user.posts.length}`,
    );
    for (const post of user.posts) {
      console.log(
        `  • ${formatDateTime(post.createdAt)} | ${post.title}`,
      );
    }
  }
}

async function main() {
  try {
    await sequelize.authenticate();
    console.log(`Подключение к SQLite установлено: ${storage}`);

    // Для учебной демонстрации каждый запуск пересоздаёт таблицы и тестовые данные.
    await sequelize.sync({ force: true });
    console.log('Синхронизация выполнена: все таблицы созданы заново.');

    const counts = await seedDatabase();
    console.log(
      `Тестовые данные добавлены: пользователей — ${counts.users}, постов — ${counts.posts}; ` +
        `авторов — ${counts.authors}, книг — ${counts.books}; ` +
        `студентов — ${counts.students}, курсов — ${counts.courses}, записей Enrollment — ${counts.enrollments}; ` +
        `заказов — ${counts.orders}, товаров — ${counts.items}.`,
    );

    printTaskHeader(
      1,
      'Пользователи с постами после 2023-01-01',
      "getUsersWithRecentPosts(): вложенный where publishedAt > '2023-01-01', required: true",
    );
    const recentPostAuthors = await getUsersWithRecentPosts();
    printUsersWithRecentPosts(recentPostAuthors);

    printTaskHeader(
      2,
      'Все авторы, включая авторов без книг',
      "getAllAuthorsIncludingEmpty(): required: false (LEFT OUTER JOIN), order по lastName",
    );
    const allAuthors = await getAllAuthorsIncludingEmpty();
    printAuthorsWithBooks(allAuthors);

    printTaskHeader(
      3,
      'Студенты, записанные хотя бы на один курс с credits > 3',
      "getStudentsInAdvancedCourses(): вложенный where credits > 3, required: true, through: { attributes: [] }",
    );
    const advancedStudents = await getStudentsInAdvancedCourses();
    printStudentsWithAdvancedCourses(advancedStudents);

    printTaskHeader(
      4,
      'Заказы с товарами, у которых quantity > 2',
      "getOrdersWithBulkItems(): вложенный where quantity > 2, required: true, order createdAt DESC / price DESC",
    );
    const bulkOrders = await getOrdersWithBulkItems();
    printOrdersWithBulkItems(bulkOrders);

    printTaskHeader(
      5,
      'Активные пользователи с опубликованными постами',
      "getActiveUsersWithPublishedPosts(): where isActive: true + вложенный where status: 'published', required: true",
    );
    const activeAuthors = await getActiveUsersWithPublishedPosts();
    printActiveUsersWithPublishedPosts(activeAuthors);

    console.log('\nВсе пять заданий выполнены.');
  } finally {
    await sequelize.close();
    console.log('Соединение с базой данных закрыто.');
  }
}

main().catch((error) => {
  console.error('\nОшибка выполнения приложения:');
  console.error(error);
  process.exitCode = 1;
});
