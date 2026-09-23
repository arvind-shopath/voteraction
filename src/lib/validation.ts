export function validatePasswordStrength(password: string): { isValid: boolean; message: string } {
    if (!password || password.trim().length === 0) {
        return { isValid: false, message: "कृपया पासवर्ड दर्ज करें।" };
    }

    if (password.length < 6) {
        return { isValid: false, message: "पासवर्ड कम से कम 6 अक्षरों का होना जरूरी है।" };
    }

    if (!/[A-Z]/.test(password)) {
        return { isValid: false, message: "पासवर्ड में कम से कम 1 बड़ा अक्षर (A-Z) होना जरूरी है।" };
    }

    if (!/[a-z]/.test(password)) {
        return { isValid: false, message: "पासवर्ड में कम से कम 1 छोटा अक्षर (a-z) होना जरूरी है।" };
    }

    if (!/[0-9]/.test(password)) {
        return { isValid: false, message: "पासवर्ड में कम से कम 1 अंक (0-9) होना जरूरी है।" };
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return { isValid: false, message: "पासवर्ड में कम से कम 1 स्पेशल कैरेक्टर (@, #, $, ! आदि) होना जरूरी है।" };
    }

    return { isValid: true, message: "पासवर्ड सुरक्षित व मान्य है।" };
}
