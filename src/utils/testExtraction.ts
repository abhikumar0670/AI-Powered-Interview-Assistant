// Test file for debugging field extraction

const testText = `
Abhishek Kumar
Email: abhikumar0670@gmail.com
Phone: +91 8604559981
Mobile: 8604559981

Software Developer
Experience in React, Node.js, and TypeScript

Skills:
- JavaScript
- React
- Node.js
`;

const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const phoneRegex = /(?:\+?91[-.\s]?)?(?:\(?\d{3,4}\)?[-.\s]?)?(?:\d{3}[-.\s]?\d{4}|\d{2}[-.\s]?\d{2}[-.\s]?\d{2}[-.\s]?\d{4}|\d{4}[-.\s]?\d{6}|\d{10})/g;

console.log('Test text:', testText);
console.log('Email match:', testText.match(emailRegex));
console.log('Phone match:', testText.match(phoneRegex));

// Test broader phone pattern
const broadPhoneRegex = /(?:\+91|91)?[-.\s]?[6789]\d{9}/g;
console.log('Broad phone match:', testText.match(broadPhoneRegex));