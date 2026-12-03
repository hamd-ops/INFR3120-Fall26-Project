let mongoose = require('mongoose');
let passportLocalMongoose = require('passport-local-mongoose').default;

let User = mongoose.Schema({
  username: { type: String, trim: true, required: true, unique: true, maxlength: 40 },
  email: { type: String, trim: true, required: true, maxlength: 254 },
  displayName: { type: String, trim: true, required: true, maxlength: 80 }
});
User.plugin(passportLocalMongoose);
module.exports.User = mongoose.model('User', User);