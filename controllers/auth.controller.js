// const User = require("../models/user.model");
// const bcrypt = require("bcrypt");

// // [POST] /api/auth/register
// module.exports.register = async (req, res) => {
//   const { email, password, theme } = req.body; // Thêm theme

//   const existEmail = await User.findOne({ email: email });

//   if (existEmail) {
//     res.json({
//       code: 400,
//       message: "Email đã tồn tại!",
//     });
//   } else {
//     const saltRounds = 10;
//     const hashedPassword = await bcrypt.hash(password, saltRounds);

//     const user = new User({
//       email,
//       password: hashedPassword,
//       theme: theme || "light", // Mặc định là light nếu không truyền
//     });

//     await user.save();

//     const token = user.tokenUser;
//     const expiresTime = 1000 * 60 * 60 * 24 * 365;

//     res.cookie("tokenUser", token, {
//       expires: new Date(Date.now() + expiresTime),
//       path: "/",
//     });

//     res.json({
//       code: 200,
//       message: "Đăng ký thành công!",
//       tokenUser: token,
//       user: {
//         _id: user._id,
//         email: user.email,
//         theme: user.theme,
//       },
//     });
//   }
// };

// // [POST] /api/auth/login
// module.exports.login = async (req, res) => {
//   console.log("Login request received:", req.body);

//   const { email, username, password } = req.body;
//   const loginField = email || username;

//   if (!loginField || !password) {
//     return res.status(400).json({
//       code: 400,
//       message: "Vui lòng nhập đầy đủ thông tin!",
//     });
//   }

//   try {
//     const user = await User.findOne({
//       $or: [{ email: loginField }, { username: loginField }],
//     });

//     if (!user) {
//       return res.status(400).json({
//         code: 400,
//         message: "Tài khoản không tồn tại!",
//       });
//     }

//     const isMatch = await bcrypt.compare(password, user.password);

//     if (!isMatch) {
//       return res.status(400).json({
//         code: 400,
//         message: "Mật khẩu không đúng!",
//       });
//     }

//     const token = user.tokenUser;
//     const expiresTime = 1000 * 60 * 60 * 24 * 30;

//     res.cookie("tokenUser", token, {
//       expires: new Date(Date.now() + expiresTime),
//       path: "/",
//     });

//     res.status(200).json({
//       code: 200,
//       message: "Đăng nhập thành công!",
//       token: token,
//       user: {
//         _id: user._id,
//         username: user.username,
//         email: user.email,
//         theme: user.theme || "light", // Trả về theme
//       },
//     });
//   } catch (error) {
//     console.error("Login error:", error);
//     res.status(500).json({
//       code: 500,
//       message: "Lỗi server, vui lòng thử lại!",
//     });
//   }
// };
const User = require("../models/user.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");

module.exports.register = async (req, res) => {
  const { email, password, theme } = req.body;

  const existEmail = await User.findOne({ email });

  if (existEmail) {
    return res.json({
      code: 400,
      message: "Email đã tồn tại!",
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = new User({
    email,
    password: hashedPassword,
    theme: theme || "light",
  });

  await user.save();

  // tạo JWT
  const token = jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "30d" }
  );

  // set cookie
  res.cookie("tokenUser", token, {
    httpOnly: true,
    secure: false,
    path: "/",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  res.json({
    code: 200,
    message: "Đăng ký thành công!",
    token,
    user: {
      _id: user._id,
      email: user.email,
      theme: user.theme,
    },
  });
};


module.exports.login = async (req, res) => {
  const { email, username, password } = req.body;

  const loginField = email || username;

  const user = await User.findOne({
    $or: [{ email: loginField }, { username: loginField }],
  });

  if (!user) {
    return res.status(400).json({
      code: 400,
      message: "Tài khoản không tồn tại!",
    });
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(400).json({
      code: 400,
      message: "Mật khẩu không đúng!",
    });
  }

  // tạo JWT
  const token = jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "30d" }
  );

  // set cookie
  res.cookie("tokenUser", token, {
    httpOnly: true,
    secure: false,
    path: "/",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  res.status(200).json({
    code: 200,
    message: "Đăng nhập thành công!",
    token,
    user: {
      _id: user._id,
      email: user.email,
      theme: user.theme || "light",
    },
  });
};
// [GET] /api/auth/me
module.exports.me = async (req, res) => {
  const token = req.cookies.tokenUser;
if (!token) return res.status(401).json({ authenticated: false });

try {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  res.json({
    authenticated: true,
    user: {
      _id: decoded.id,
      email: decoded.email,
      // nếu muốn, theme cũng có thể encode trong token
    }
  });
} catch (err) {
  return res.status(401).json({ authenticated: false });
}
};

const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "http://localhost:5000/api/auth/google/callback"   // HERE!
);


// [GET] /api/auth/google
module.exports.loginWithGoogle = (req, res) => {
  const redirectUrl = client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["profile", "email"]
  });

  res.redirect(redirectUrl);
};



// [GET] /api/auth/google/callback
module.exports.googleCallback = async (req, res) => {
  const code = req.query.code;

  const { tokens } = await client.getToken(code);
  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();

  let user = await User.findOne({ email: payload.email });

  if (!user) {
    user = new User({
      email: payload.email,
      password: null,
      username: payload.name,
      avatar: payload.picture,
      theme: "light",
    });
    await user.save();
  }

  // tạo JWT
  const token = jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "30d" }
  );

  // set cookie
  res.cookie("tokenUser", token, {
    httpOnly: true,
    secure: false,
    path: "/",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  // Chuyển về frontend
  res.redirect("http://localhost:3000/listnovel");
};