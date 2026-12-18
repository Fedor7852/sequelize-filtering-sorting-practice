const { Op } = require('sequelize');
const {
  User,
  Post,
  Author,
  Book,
  Student,
  Course,
  Order,
  Item,
} = require('./models');

/**
 * ЗАДАНИЕ 1. Пользователи с постами после 01.01.2023.
 *
 * where: вложенный where с Op.gt сравнивает publishedAt поста с '2023-01-01'.
 *        Поле принадлежит Post, поэтому условие находится внутри include, а не
 *        в верхнеуровневом where модели User. В результат попадают только
 *        посты, прошедшие этот фильтр.
 * required: true превращает LEFT JOIN в INNER JOIN, поэтому пользователи без
 *           подходящего поста (например, Дмитрий) в выборку не попадают.
 * order: первый элемент сортирует пользователей по name ASC; вложенный массив
 *        [{ model: Post, as: 'posts' }, 'publishedAt', 'DESC'] сортирует
 *        посты каждого пользователя от новых к старым.
 */
async function getUsersWithRecentPosts() {
  return User.findAll({
    include: [
      {
        model: Post,
        as: 'posts',
        where: {
          publishedAt: { [Op.gt]: '2023-01-01' },
        },
        required: true,
      },
    ],
    order: [
      ['name', 'ASC'],
      [{ model: Post, as: 'posts' }, 'publishedAt', 'DESC'],
    ],
  });
}

/**
 * ЗАДАНИЕ 2. Все авторы, включая авторов без книг.
 *
 * where: намеренно отсутствует и на верхнем уровне, и внутри include — нужны
 *        все авторы, а не только те, у кого есть книги.
 * required: false сохраняет LEFT OUTER JOIN. Автор без книг остаётся в
 *           результате, а его свойство books будет пустым массивом [].
 * order: [['lastName', 'ASC']] сортирует авторов по фамилии. Сортировка
 *        книг в этом задании не требуется.
 */
async function getAllAuthorsIncludingEmpty() {
  return Author.findAll({
    include: [
      {
        model: Book,
        as: 'books',
        required: false,
      },
    ],
    order: [['lastName', 'ASC']],
  });
}

/**
 * ЗАДАНИЕ 3. Студенты, записанные хотя бы на один курс с credits > 3.
 *
 * where: вложенное условие credits > 3 применяется к связанной модели Course
 *        внутри include. В каждом курсе остаются только строки, прошедшие
 *        фильтр; студенты без таких курсов (Борис) отсекаются.
 * required: true делает JOIN внутренним и реализует семантику «есть хотя бы
 *           один подходящий курс».
 * order: name ASC сортирует студентов по имени; вложенный массив с моделью
 *        Course и псевдонимом courses сортирует курсы по title ASC.
 * through: { attributes: [] } не выбирает столбцы Enrollment (дата записи,
 *          оценка), поэтому в каждый курс не попадают поля соединительной
 *          таблицы.
 */
async function getStudentsInAdvancedCourses() {
  return Student.findAll({
    include: [
      {
        model: Course,
        as: 'courses',
        where: {
          credits: { [Op.gt]: 3 },
        },
        required: true,
        through: { attributes: [] },
      },
    ],
    order: [
      ['name', 'ASC'],
      [{ model: Course, as: 'courses' }, 'title', 'ASC'],
    ],
  });
}

/**
 * ЗАДАНИЕ 4. Заказы с товарами, у которых quantity > 2.
 *
 * where: вложенное quantity > 2 относится к Item. В заказ попадают только
 *        товары, самостоятельно прошедшие фильтр: например, ноутбук с
 *        quantity = 1 не выводится, даже если заказ прошёл из-за монитора.
 * required: true отбрасывает заказы без ни одного товара с quantity > 2
 *           (ORD-1002 остаётся за пределами результата).
 * order: createdAt DESC сортирует заказы от новых к старым; вложенный массив
 *        [{ model: Item, as: 'items' }, 'price', 'DESC'] сортирует товары
 *        внутри каждого заказа по убыванию цены.
 */
async function getOrdersWithBulkItems() {
  return Order.findAll({
    include: [
      {
        model: Item,
        as: 'items',
        where: {
          quantity: { [Op.gt]: 2 },
        },
        required: true,
      },
    ],
    order: [
      ['createdAt', 'DESC'],
      [{ model: Item, as: 'items' }, 'price', 'DESC'],
    ],
  });
}

/**
 * ЗАДАНИЕ 5. Активные пользователи с хотя бы одним опубликованным постом.
 *
 * where: верхнеуровневый where { isActive: true } фильтрует родительскую
 *        модель User. Вложенный where { status: 'published' } фильтрует
 *        связанную модель Post и не смешивается с родительским условием.
 * required: true заставляет использовать INNER JOIN: пользователи без
 *           опубликованных постов (Дмитрий) и неактивные пользователи (Елена)
 *           в результат не попадают.
 * order: name ASC сортирует пользователей по имени; вложенный массив с Post,
 *        as: 'posts' сортирует опубликованные посты по createdAt DESC.
 */
async function getActiveUsersWithPublishedPosts() {
  return User.findAll({
    where: {
      isActive: true,
    },
    include: [
      {
        model: Post,
        as: 'posts',
        where: {
          status: 'published',
        },
        required: true,
      },
    ],
    order: [
      ['name', 'ASC'],
      [{ model: Post, as: 'posts' }, 'createdAt', 'DESC'],
    ],
  });
}

module.exports = {
  getUsersWithRecentPosts,
  getAllAuthorsIncludingEmpty,
  getStudentsInAdvancedCourses,
  getOrdersWithBulkItems,
  getActiveUsersWithPublishedPosts,
};
