const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'mydb.sqlite'));

// Включение поддержки внешних ключей
db.run('PRAGMA foreign_keys = ON');

// Создание таблиц
db.serialize(() => {
    // Таблица пользователей
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            age INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Таблица заказов
    db.run(`
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            product TEXT NOT NULL,
            price REAL,
            quantity INTEGER DEFAULT 1,
            order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    console.log('Таблицы созданы или уже существуют');
});

// Функция для добавления пользователя
function addUser(name, email, age, callback) {
    const stmt = db.prepare('INSERT INTO users (name, email, age) VALUES (?, ?, ?)');
    stmt.run(name, email, age, function(err) {
        if (err) {
            console.error('Ошибка добавления пользователя:', err.message);
            callback(err);
        } else {
            console.log(`✅ Пользователь добавлен с ID: ${this.lastID}`);
            callback(null, this.lastID);
        }
    });
    stmt.finalize();
}

// Функция для добавления заказа
function addOrder(userId, product, price, quantity = 1, callback) {
    const stmt = db.prepare('INSERT INTO orders (user_id, product, price, quantity) VALUES (?, ?, ?, ?)');
    stmt.run(userId, product, price, quantity, function(err) {
        if (err) {
            console.error('Ошибка добавления заказа:', err.message);
            callback(err);
        } else {
            console.log(`✅ Заказ добавлен с ID: ${this.lastID}`);
            callback(null, this.lastID);
        }
    });
    stmt.finalize();
}

// Функция для получения всех пользователей с их заказами
function getUsersWithOrders() {
    db.all(`
        SELECT 
            u.*,
            GROUP_CONCAT(o.product || ' (' || o.quantity || ')') as orders
        FROM users u
        LEFT JOIN orders o ON u.id = o.user_id
        GROUP BY u.id
    `, [], (err, rows) => {
        if (err) {
            console.error('Ошибка получения данных:', err.message);
        } else {
            console.log('\n📊 Пользователи с заказами:');
            console.table(rows);
        }
    });
}

// Функция для поиска пользователей по имени
function searchUsers(searchTerm) {
    db.all(
        'SELECT * FROM users WHERE name LIKE ?',
        [`%${searchTerm}%`],
        (err, rows) => {
            if (err) {
                console.error('Ошибка поиска:', err.message);
            } else {
                console.log(`\n🔍 Найдено пользователей: ${rows.length}`);
                console.table(rows);
            }
        }
    );
}

// Пример использования
async function example() {
    // Добавляем пользователей
    await addUser('Иван Петров', 'ivan@email.com', 30, () => {});
    await addUser('Мария Сидорова', 'maria@email.com', 25, () => {});
    
    // Добавляем заказы
    await addOrder(1, 'Ноутбук', 75000, 1, () => {});
    await addOrder(1, 'Мышь', 1500, 2, () => {});
    await addOrder(2, 'Книга', 500, 3, () => {});

    // Получаем данные
    getUsersWithOrders();
    
    // Поиск пользователей
    searchUsers('Иван');

    // Закрываем соединение через 2 секунды
    setTimeout(() => {
        db.close((err) => {
            if (err) {
                console.error('Ошибка закрытия БД:', err.message);
            } else {
                console.log('\n✅ Соединение с БД закрыто');
            }
        });
    }, 2000);
}

example();