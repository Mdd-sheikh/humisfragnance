// Shared address validation (Settings page). Mirrors what the checkout form expects.
export const EMPTY_ADDRESS = {
  label: "Home",
  fullName: "",
  phone: "",
  addressLine1: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  isDefault: false,
};

export const cleanPhone = (v = "") => v.replace(/[\s-]/g, "");

export function validateAddress(form) {
  const errors = {};
  const phone = cleanPhone(form.phone).replace(/^\+?91/, "");
  const india = form.country === "India";

  if (!form.fullName.trim()) errors.fullName = "Enter the recipient's full name.";
  if (india ? !/^[6-9]\d{9}$/.test(phone) : phone.length < 7) {
    errors.phone = india ? "Enter a valid 10-digit mobile number." : "Enter a valid phone number.";
  }
  if (!form.addressLine1.trim()) errors.addressLine1 = "Enter the house / street address.";
  if (!form.city.trim()) errors.city = "Enter the city.";
  if (!form.state.trim()) errors.state = "Enter the state.";
  if (india ? !/^\d{6}$/.test(form.postalCode.trim()) : !form.postalCode.trim()) {
    errors.postalCode = india ? "Enter a 6-digit PIN code." : "Enter the postal code.";
  }
  return errors;
}

// 0-4 strength score for the password meter
export function passwordStrength(pw = "") {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) score++;
  return score;
}
