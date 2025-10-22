const { toTitleCase, validateEmail } = require("../config/function");
const bcrypt = require("bcryptjs");
const userModel = require("../models/users");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config/keys");

class Auth {
  // Create default admin user if not exists
  async createDefaultAdmin() {
    try {
      const adminExists = await userModel.findOne({ userRole: 1 });
      if (!adminExists) {
        const defaultAdminPassword = bcrypt.hashSync("admin123", 10);
        const defaultAdmin = new userModel({
          name: "Admin",
          email: "admin@meezan.com",
          password: defaultAdminPassword,
          userRole: 1,
          phoneNumber: 1234567890
        });
        await defaultAdmin.save();
        console.log("Default admin created:");
        console.log("Email: admin@meezan.com");
        console.log("Password: admin123");
        console.log("Please change the password after first login!");
      }
    } catch (error) {
      console.log("Error creating default admin:", error);
    }
  }

  async isAdmin(req, res) {
    let { loggedInUserId } = req.body;
    try {
      let loggedInUserRole = await userModel.findById(loggedInUserId);
      res.json({ role: loggedInUserRole.userRole });
    } catch {
      res.status(404);
    }
  }

  async allUser(req, res) {
    try {
      let allUser = await userModel.find({});
      res.json({ users: allUser });
    } catch {
      res.status(404);
    }
  }

  /* User Registration/Signup controller  */
  async postSignup(req, res) {
    let { name, email, password, cPassword } = req.body;
    let error = {};
    if (!name || !email || !password || !cPassword) {
      error = {
        ...error,
        name: "Filed must not be empty",
        email: "Filed must not be empty",
        password: "Filed must not be empty",
        cPassword: "Filed must not be empty",
      };
      return res.json({ error });
    }
    if (name.length < 3 || name.length > 25) {
      error = { ...error, name: "Name must be 3-25 charecter" };
      return res.json({ error });
    } else {
      if (validateEmail(email)) {
        name = toTitleCase(name);
        if ((password.length > 255) | (password.length < 8)) {
          error = {
            ...error,
            password: "Password must be 8 charecter",
            name: "",
            email: "",
          };
          return res.json({ error });
        } else {
          // If Email & Number exists in Database then:
          try {
            password = bcrypt.hashSync(password, 10);
            const data = await userModel.findOne({ email: email });
            if (data) {
              error = {
                ...error,
                password: "",
                name: "",
                email: "Email already exists",
              };
              return res.json({ error });
            } else {
              let newUser = new userModel({
                name,
                email,
                password,
                // ========= Here role 1 for admin signup role 0 for customer signup =========
                userRole: 0, // 0 = Customer, 1 = Admin
              });
              newUser
                .save()
                .then((data) => {
                  return res.json({
                    success: "Account create successfully. Please login",
                  });
                })
                .catch((err) => {
                  console.log(err);
                });
            }
          } catch (err) {
            console.log(err);
          }
        }
      } else {
        error = {
          ...error,
          password: "",
          name: "",
          email: "Email is not valid",
        };
        return res.json({ error });
      }
    }
  }

  /* Check if admin exists in database */
  async checkAdminExists(req, res) {
    try {
      const adminUser = await userModel.findOne({ userRole: 1 });
      if (adminUser) {
        return res.json({
          exists: true,
          admin: {
            email: adminUser.email,
            name: adminUser.name,
            id: adminUser._id
          }
        });
      } else {
        return res.json({ exists: false, message: "No admin found in database" });
      }
    } catch (error) {
      return res.json({ error: "Database error", details: error.message });
    }
  }

  /* Manual Admin Creation - For Testing */
  async createAdminManually(req, res) {
    try {
      // Check if admin already exists
      const adminExists = await userModel.findOne({ userRole: 1 });
      if (adminExists) {
        return res.json({ message: "Admin already exists", admin: { email: adminExists.email, name: adminExists.name } });
      }

      // Create new admin
      const defaultAdminPassword = bcrypt.hashSync("admin123", 10);
      const defaultAdmin = new userModel({
        name: "Admin",
        email: "admin@meezan.com",
        password: defaultAdminPassword,
        userRole: 1,
        phoneNumber: 1234567890
      });

      const savedAdmin = await defaultAdmin.save();
      return res.json({
        success: "Admin created successfully",
        admin: {
          email: "admin@meezan.com",
          password: "admin123",
          id: savedAdmin._id
        }
      });
    } catch (error) {
      console.log("Error creating admin manually:", error);
      return res.json({ error: "Failed to create admin", details: error.message });
    }
  }

  /* User Login/Signin controller  */
  async postSignin(req, res) {
    let { email, password } = req.body;
    if (!email || !password) {
      return res.json({
        error: "Fields must not be empty",
      });
    }
    try {
      const data = await userModel.findOne({ email: email });
      if (!data) {
        return res.json({
          error: "Invalid email or password",
        });
      } else {
        const login = await bcrypt.compare(password, data.password);
        if (login) {
          const token = jwt.sign(
            { _id: data._id, role: data.userRole },
            JWT_SECRET
          );
          const encode = jwt.verify(token, JWT_SECRET);
          return res.json({
            token: token,
            user: encode,
          });
        } else {
          return res.json({
            error: "Invalid email or password",
          });
        }
      }
    } catch (err) {
      console.log(err);
    }
  }
}

const authController = new Auth();
module.exports = authController;
