// import emailjs from '@emailjs/browser';

// export const sendOtpEmail = async (
//   toEmail: string,
//   otpCode: string,
//   userName: string
// ) => {
//   return emailjs.send(
//     import.meta.env.VITE_EMAILJS_SERVICE_ID,
//     import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
//     {
//       email: toEmail,        // {{email}}
//       otp_code: otpCode,     // {{otp_code}}
//       user_name: userName    // {{user_name}}
//     }
//   );
// };



// import emailjs from "@emailjs/browser";

// export const sendOtpEmail = async (
//   email: string,
//   otp: string,
//   userName: string
// ) => {
//   return emailjs.send(
//     import.meta.env.VITE_EMAILJS_SERVICE_ID,
//     import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
//     {
//       email,
//       otp_code: otp,
//       user_name: userName,
//     }
//   );
// };





// import emailjs from "@emailjs/browser";

// export const sendOtpEmail = async (
//   email: string,
//   otp: string,
//   userName: string
// ) => {
//   console.log("📧 EmailJS payload:", {
//     email,
//     otp_code: otp,
//     user_name: userName,
//   });

//   return emailjs.send(
//     import.meta.env.VITE_EMAILJS_SERVICE_ID!,
//     import.meta.env.VITE_EMAILJS_TEMPLATE_ID!,
//     {
//       email,                // {{email}}
//       otp_code: otp,        // {{otp_code}}
//       user_name: userName,  // {{user_name}}
//     }
//   );
// };
