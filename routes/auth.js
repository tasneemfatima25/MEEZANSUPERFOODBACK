const express = require("express");
const router = express.Router();
const authController = require("../controller/auth");
const { loginCheck, isAuth, isAdmin } = require("../middleware/auth");

router.post("/isadmin", authController.isAdmin);
router.post("/signup", authController.postSignup);
router.post("/signin", authController.postSignin);
router.get("/check-admin", authController.checkAdminExists);
router.post("/create-admin", authController.createAdminManually);
router.post("/user", loginCheck, isAuth, isAdmin, authController.allUser);

module.exports = router;
