import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import type { ResumeData } from '../types';

// Configure PDF.js worker for Vite
if (typeof window !== 'undefined') {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    console.log('PDF.js worker configured:', pdfjsLib.GlobalWorkerOptions.workerSrc);
  } catch (error) {
    console.warn('Failed to configure PDF.js worker:', error);
    // Fallback to CDN
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
  }
}

export class ResumeParser {
  private static extractContactInfo(text: string): ResumeData {
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
    // Improved phone regex to match various international formats including Indian numbers
    const phoneRegex = /(?:\+?91[-.\s]?)?(?:\(?\d{3,4}\)?[-.\s]?)?(?:\d{3}[-.\s]?\d{4}|\d{2}[-.\s]?\d{2}[-.\s]?\d{2}[-.\s]?\d{4}|\d{4}[-.\s]?\d{6}|\d{10})/g;
    
    console.log('Extracting contact info from text (first 500 chars):', text.substring(0, 500));
    
    // Extract email
    const emailMatch = text.match(emailRegex);
    const email = emailMatch ? emailMatch[0] : undefined;
    console.log('Extracted email:', email);
    
    // Extract phone - try multiple patterns
    const phoneMatch = text.match(phoneRegex);
    let phone = phoneMatch ? phoneMatch[0] : undefined;
    
    // If first pattern didn't work, try a broader search
    if (!phone) {
      const broadPhoneRegex = /(?:\+91|91)?[-.\s]?[6789]\d{9}/g;
      const broadMatch = text.match(broadPhoneRegex);
      phone = broadMatch ? broadMatch[0] : undefined;
    }
    
    // Clean phone number
    if (phone) {
      phone = phone.replace(/[-.\s()]/g, '');
      if (phone.startsWith('91') && phone.length === 12) {
        phone = '+91' + phone.substring(2);
      } else if (phone.length === 10 && /^[6789]/.test(phone)) {
        phone = '+91' + phone;
      }
    }
    console.log('Extracted phone:', phone);
    
    // Extract name (usually the first line or first few words)
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    let name: string | undefined;
    
    // Look for name in first few lines, avoiding emails and phones
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const line = lines[i].trim();
      if (line && 
          !line.includes('@') && 
          !phoneRegex.test(line) && 
          line.length > 2 && 
          line.length < 50 &&
          !/^\d+$/.test(line) &&
          !/^(resume|cv|curriculum vitae|profile|professional|experience|education|skills)$/i.test(line)) {
        // This looks like a name
        name = line;
        break;
      }
    }
    
    // If name extraction fails, try to find capitalized words
    if (!name) {
      const words = text.split(/\s+/).filter(word => word.length > 2);
      const capitalWords = words.filter(word => /^[A-Z][a-z]+$/.test(word));
      if (capitalWords.length >= 2) {
        name = capitalWords.slice(0, 2).join(' ');
      }
    }
    
    console.log('Extracted name:', name);
    
    // Clean and trim all extracted data
    const cleanedData = {
      name: name?.trim() || undefined,
      email: email?.trim() || undefined,
      phone: phone?.trim() || undefined,
      text,
    };
    
    console.log('Final cleaned data:', cleanedData);
    
    return cleanedData;
  }
  
  public static async parsePDF(file: File): Promise<ResumeData> {
    try {
      console.log('Starting PDF parsing for file:', file.name, 'Size:', file.size);
      
      // Validate file
      if (file.size === 0) {
        throw new Error('PDF file is empty');
      }
      
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        throw new Error('PDF file is too large (max 50MB)');
      }
      
      const arrayBuffer = await file.arrayBuffer();
      console.log('ArrayBuffer created, size:', arrayBuffer.byteLength);
      
      // Create loading task with basic options
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
      });
      
      const pdf = await loadingTask.promise;
      console.log('PDF loaded successfully, pages:', pdf.numPages);
      
      let fullText = '';
      
      // Extract text from all pages
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        try {
          const page = await pdf.getPage(pageNum);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => item.str || '')
            .join(' ');
          fullText += pageText + '\n';
          console.log(`Page ${pageNum} extracted, text length:`, pageText.length);
        } catch (pageError) {
          console.warn(`Failed to extract text from page ${pageNum}:`, pageError);
          // Continue with other pages
        }
      }
      
      if (fullText.trim().length === 0) {
        throw new Error('No text could be extracted from the PDF file');
      }
      
      console.log('PDF parsing completed, total text length:', fullText.length);
      return this.extractContactInfo(fullText);
    } catch (error) {
      console.error('Error parsing PDF:', error);
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('Invalid PDF')) {
          throw new Error('Invalid PDF file format. Please ensure the file is a valid PDF.');
        }
        if (error.message.includes('Password')) {
          throw new Error('Password-protected PDFs are not supported. Please upload an unprotected PDF.');
        }
        if (error.message.includes('corrupt')) {
          throw new Error('The PDF file appears to be corrupted. Please try a different file.');
        }
        // Re-throw custom errors as-is
        if (error.message.includes('empty') || error.message.includes('too large') || error.message.includes('No text')) {
          throw error;
        }
      }
      
      throw new Error('Failed to parse PDF file. Please ensure the file is a valid, unprotected PDF.');
    }
  }
  
  public static async parseDOCX(file: File): Promise<ResumeData> {
    try {
      console.log('Starting DOCX parsing for file:', file.name, 'Size:', file.size);
      
      if (file.size === 0) {
        throw new Error('DOCX file is empty');
      }
      
      const arrayBuffer = await file.arrayBuffer();
      console.log('DOCX ArrayBuffer created, size:', arrayBuffer.byteLength);
      
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value;
      console.log('DOCX text extracted, length:', text.length);
      console.log('DOCX text preview (first 300 chars):', text.substring(0, 300));
      
      if (text.trim().length === 0) {
        throw new Error('No text could be extracted from the DOCX file');
      }
      
      const contactInfo = this.extractContactInfo(text);
      console.log('DOCX parsing completed, extracted data:', contactInfo);
      
      return contactInfo;
    } catch (error) {
      console.error('Error parsing DOCX:', error);
      throw new Error('Failed to parse DOCX file. Please ensure the file is not corrupted.');
    }
  }
  
  public static async parseResume(file: File): Promise<ResumeData> {
    const fileType = file.type;
    const fileName = file.name.toLowerCase();
    
    console.log('Parsing file:', fileName, 'Type:', fileType);
    
    if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
      return this.parsePDF(file);
    } else if (
      fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileName.endsWith('.docx')
    ) {
      return this.parseDOCX(file);
    } else {
      throw new Error(`Unsupported file format: ${fileType || 'unknown'}. Please upload a PDF or DOCX file.`);
    }
  }
  
  public static validateResumeData(data: ResumeData): { isValid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];
    
    console.log('Validating resume data:', data);
    
    // Trim and check name
    const name = data.name?.trim();
    if (!name || name.length === 0) {
      missingFields.push('name');
      console.log('Name is missing or empty:', data.name);
    } else {
      console.log('Name is valid:', name);
    }
    
    // Trim and check email
    const email = data.email?.trim();
    if (!email || email.length === 0) {
      missingFields.push('email');
      console.log('Email is missing or empty:', data.email);
    } else {
      console.log('Email is valid:', email);
    }
    
    // Trim and check phone
    const phone = data.phone?.trim();
    if (!phone || phone.length === 0) {
      missingFields.push('phone');
      console.log('Phone is missing or empty:', data.phone);
    } else {
      console.log('Phone is valid:', phone);
    }
    
    console.log('Missing fields:', missingFields);
    
    return {
      isValid: missingFields.length === 0,
      missingFields,
    };
  }
}