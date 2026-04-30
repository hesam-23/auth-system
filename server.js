const fs = require('fs');
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = './users.json';
const getUsers = () => {
  if (!fs.existsSync(path)) return [];
  return JSON.parse(fs.readFileSync(path));
};

const saveUsers = (users) => {
  fs.writeFileSync(path, JSON.stringify(users, null, 2));
};


const app = express();


app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
  secret: 'mySecretKey',
  resave: false,
  saveUninitialized: true
}));



// ===== Register =====
app.post('/register', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password || password.length < 8)
    return res.send('Password must be at least 8 characters');

  let users = getUsers();

  const exists = users.find(u => u.email === email);
  if (exists) return res.send('Email already registered');

  const hashedPassword = await bcrypt.hash(password, 10);

  users.push({
    id: Date.now(),
    email,
    password: hashedPassword
  });

  saveUsers(users);

  res.send('Registration successful!');
});


// ===== Login =====
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  let users = getUsers();
  const user = users.find(u => u.email === email);

  if (!user) return res.send('Incorrect email');

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.send('Incorrect password');

  req.session.userId = user.id;
  req.session.userEmail = user.email;

  res.send('Login successful!');
});



app.get('/profile', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/');
  }

  res.send(`
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Profile</title>

    <style>
      body {
        margin: 0;
        font-family: Arial, sans-serif;
        height: 100vh;
        overflow: hidden;
      }

      /* بک‌گراند */
      body::before {
        content: "";
        position: fixed;
        inset: 0;
        background: url("/images/80.jpg") center/cover no-repeat;
        filter: blur(2px);
        z-index: -1;
      }

      /* کانتینر وسط */
      .profile-box {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        height: 100vh;
        color: #fff;
        text-align: center;
      }

      h1 {
        font-size: 3rem;
        margin-bottom: 1rem;
      }

      p {
        font-size: 1.5rem;
        margin-bottom: 2rem;
      }

      /* دکمه Logout */
      .logout-btn {
        padding: 0.8rem 2rem;
        font-size: 1rem;
        border-radius: 5px;
        border: none;
        background: #888;
        color: #fff;
        cursor: pointer;
        transition: all 0.2s;
      }

      .logout-btn:hover {
        background: #000;
        border: 2px solid #fff;
      }
    </style>
  </head>

  <body>
    <div class="profile-box">
      <h1>Welcome 👋</h1>
      <p>${req.session.userEmail}</p>
      <form action="/logout" method="POST">
        <button type="submit" class="logout-btn">Logout</button>
      </form>
    </div>
  </body>
  </html>
  `);
});


// ===== Logout =====
app.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if(err) return res.send('Error logging out');
    res.redirect('/'); // برمیگرده به صفحه اصلی (login/register)
  });
});

// ===== Start Server =====
app.listen(3000, () => console.log('Server running on http://localhost:3000'));