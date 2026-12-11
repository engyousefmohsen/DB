// Rules for new passwords (signup and reset). The server is the authority; the browser repeats the
// simple checks only to give faster feedback.

const COMMON = new Set([
  '123456', '1234567', '12345678', '123456789', '1234567890', '12345', '1234', '111111', '000000', '121212',
  '123123', '654321', '666666', '696969', '112233', '123321', '987654321', '11111111', '00000000', '12341234',
  'password', 'password1', 'password12', 'password123', 'passw0rd', 'p@ssw0rd', 'p@ssword', 'pass1234',
  'qwerty', 'qwerty1', 'qwerty12', 'qwerty123', 'qwertyuiop', 'qwe123', 'qazwsx', 'asdfgh', 'asdfghjkl',
  'zxcvbnm', '1q2w3e4r', '1q2w3e', '1qaz2wsx', 'abc123', 'abc12345', 'abcd1234', 'abcdefgh', 'a1b2c3d4',
  'iloveyou', 'letmein', 'welcome', 'welcome1', 'admin', 'admin123', 'administrator', 'root', 'toor',
  'login', 'master', 'monkey', 'dragon', 'football', 'baseball', 'superman', 'batman', 'sunshine',
  'princess', 'shadow', 'trustno1', 'whatever', 'freedom', 'changeme', 'default', 'guest', 'test1234',
  'test123', 'testtest', 'user1234', 'mypassword', 'secret', 'megatronics', 'megatronics1', 'megatronics123',
  'egypt123', 'cairo123', 'alex1234', 'alexandria', 'mohamed123', 'ahmed123', 'ahmed1234', 'mohamed1', 'mostafa123'
]);

const MIN_LENGTH = 8;

function isSequence(str) {
  // 12345678 / abcdefgh / 87654321: every step is +1 or every step is -1
  if (str.length < 4) return false;
  let up = true, down = true;
  for (let i = 1; i < str.length; i++) {
    const diff = str.charCodeAt(i) - str.charCodeAt(i - 1);
    if (diff !== 1) up = false;
    if (diff !== -1) down = false;
  }
  return up || down;
}

/**
 * @returns {string|null} a message the user can act on, or null if the password is acceptable
 */
function checkPassword(password, { email = '', name = '' } = {}) {
  const pw = String(password ?? '');
  const lower = pw.toLowerCase();

  if (pw.length < MIN_LENGTH) return `Password must be at least ${MIN_LENGTH} characters`;
  if (pw.length > 72) return 'Password must be at most 72 characters';
  if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return 'Password must contain at least one letter and one number';
  if (COMMON.has(lower)) return 'That password is too common. Choose something harder to guess';
  if (/^(.)\1+$/.test(pw)) return 'Password cannot be one repeated character';
  if (isSequence(lower)) return 'Password cannot be a simple sequence like 12345678 or abcdefgh';
  if (new Set(lower).size < 4) return 'Password needs more variety of characters';

  const emailName = String(email).split('@')[0].toLowerCase();
  if (emailName.length >= 4 && lower.includes(emailName)) return 'Password cannot contain your email name';
  const firstName = String(name).trim().split(/\s+/)[0].toLowerCase();
  if (firstName.length >= 4 && lower.includes(firstName)) return 'Password cannot contain your name';

  return null;
}

module.exports = { checkPassword, MIN_LENGTH };
