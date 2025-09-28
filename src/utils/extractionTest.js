// Quick test to validate our extraction logic

// Test data similar to what might be in a resume
const testResume = `
John Doe
Software Engineer

Contact Information:
Email: john.doe@email.com
Phone: +91 9876543210
Mobile: 8604559981

Experience:
- 5 years in React development
- Node.js backend development

Skills:
- JavaScript, TypeScript
- React, Redux
- Node.js, Express
`;

console.log('Testing extraction with sample resume data...');

// Simulate the extraction logic
const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const phoneRegex = /(?:\+?91[-.\s]?)?(?:\(?\d{3,4}\)?[-.\s]?)?(?:\d{3}[-.\s]?\d{4}|\d{2}[-.\s]?\d{2}[-.\s]?\d{2}[-.\s]?\d{4}|\d{4}[-.\s]?\d{6}|\d{10})/g;

const emailMatch = testResume.match(emailRegex);
const phoneMatch = testResume.match(phoneRegex);

console.log('Extracted email:', emailMatch);
console.log('Extracted phone:', phoneMatch);

// Test broader phone pattern
const broadPhoneRegex = /(?:\+91|91)?[-.\s]?[6789]\d{9}/g;
const broadMatch = testResume.match(broadPhoneRegex);
console.log('Broad phone match:', broadMatch);

// Test name extraction
const lines = testResume.split('\n').filter(line => line.trim().length > 0);
let name;

for (let i = 0; i < Math.min(5, lines.length); i++) {
  const line = lines[i].trim();
  if (line && 
      !line.includes('@') && 
      !phoneRegex.test(line) && 
      line.length > 2 && 
      line.length < 50 &&
      !/^\d+$/.test(line) &&
      !/^(resume|cv|curriculum vitae|profile|professional|experience|education|skills|contact information)$/i.test(line)) {
    name = line;
    break;
  }
}

console.log('Extracted name:', name);