export const PASSWORD_POLICY_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;

export const PASSWORD_POLICY_MESSAGE =
  'password must be 8-64 characters and contain at least one uppercase letter, one lowercase letter, one number, and one special character';

export const PH_MOBILE_REGEX = /^(09|\+639)\d{9}$/;

export const PH_MOBILE_MESSAGE =
  'phoneNumber must be a valid Philippine mobile number (e.g. 09171234567)';
