const User = require("../models/user.model");

// module.exports.getUser = async (req, res) => {
//     try {
//         const token = req.body.tokenUser;
//         const resUser = await User.findOne({ tokenUser: token});
//         res.json(resUser);
//     } catch(err) {
//         console.log("err")
//         res.json(err);
//     }
// }
module.exports.getUser = async (req, res) => {
  try {
    const tokenFromBody = req.body.tokenUser;
    const authHeader = req.headers.authorization;
    const tokenFromHeader = authHeader && authHeader.startsWith('Bearer ') 
        ? authHeader.split(' ')[1] 
        : null;

    const token = tokenFromBody || tokenFromHeader;

    if (!token) {
      return res.status(401).json({
        code: 401,
        message: "Không tìm thấy token!",
        data: null
      });
    }

    const user = await User.findOne({ tokenUser: token });
    if (!user) {
      return res.status(401).json({
        code: 401,
        message: "Token không hợp lệ hoặc người dùng không tồn tại!",
        data: null
      });
    }

    return res.status(200).json({
      code: 200,
      message: "Lấy thông tin người dùng thành công!",
      data: {
        _id: user._id,
        email: user.email,
        username: user.username
      }
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: "Lỗi server!",
      data: null,
      error: err.message
    });
  }
};
// [PATCH] /api/user/update-theme
module.exports.updateTheme = async (req, res) => {
  try {
    const { theme } = req.body;
    const userId = req.user._id; // Từ middleware auth
    
    await User.findByIdAndUpdate(userId, { theme: theme });
    
    res.json({
      code: 200,
      message: "Cập nhật theme thành công!",
      theme: theme
    });
  } catch (error) {
    res.status(500).json({
      code: 500,
      message: "Lỗi khi cập nhật theme!"
    });
  }
};

