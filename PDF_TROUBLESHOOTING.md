# PDF Upload Troubleshooting Guide

## Common PDF Upload Issues and Solutions

### Issue: "Failed to parse PDF file. Please ensure the file is not corrupted."

#### Possible Causes & Solutions:

1. **PDF.js Worker Not Loading**
   - **Solution**: Check browser console for worker-related errors
   - **Fix**: Refresh the page and try again

2. **Corrupted or Invalid PDF**
   - **Solution**: Try a different PDF file
   - **Test**: Use a simple PDF created from Word or Google Docs

3. **Password-Protected PDF**
   - **Error**: "Password-protected PDFs are not supported"
   - **Solution**: Remove password protection or use a different file

4. **Large File Size**
   - **Error**: "PDF file is too large (max 50MB)"
   - **Solution**: Compress the PDF or use a smaller file

5. **Empty or Scanned PDF**
   - **Error**: "No text could be extracted from the PDF file"
   - **Solution**: Use a PDF with selectable text, not just images

### Testing Steps:

1. **Create a Test PDF**:
   - Open a text editor (Notepad, Word, Google Docs)
   - Add this text:
     ```
     John Doe
     john.doe@email.com
     (555) 123-4567
     
     Full Stack Developer
     5+ years experience with React, Node.js, and MongoDB.
     ```
   - Save/Export as PDF

2. **Check File Properties**:
   - File size should be under 50MB
   - File should have `.pdf` extension
   - File should not be password-protected

3. **Browser Console Check**:
   - Open Developer Tools (F12)
   - Check Console tab for errors
   - Look for PDF.js worker messages

4. **Alternative Test**:
   - Try uploading a DOCX file instead
   - If DOCX works but PDF doesn't, it's a PDF.js configuration issue

### Expected Console Output (when working):
```
Parsing file: resume.pdf Type: application/pdf
PDF.js worker configured: /pdf.worker.min.mjs
Starting PDF parsing for file: resume.pdf Size: 12345
ArrayBuffer created, size: 12345
PDF loaded successfully, pages: 1
Page 1 extracted, text length: 156
PDF parsing completed, total text length: 156
```

### Common Error Messages:

| Error | Cause | Solution |
|-------|--------|----------|
| "Invalid PDF file format" | File is not a valid PDF | Use a proper PDF file |
| "Password-protected PDFs are not supported" | PDF requires password | Remove password protection |
| "PDF file is too large" | File exceeds 50MB limit | Compress or use smaller file |
| "No text could be extracted" | PDF contains only images | Use PDF with selectable text |
| "Worker loading failed" | PDF.js worker issue | Refresh page and try again |

### Workaround:
If PDF upload continues to fail, you can:
1. Convert your PDF to DOCX using online tools
2. Upload the DOCX file instead
3. The application works perfectly with DOCX files

### Contact Support:
If none of these solutions work, please provide:
- Browser name and version
- PDF file size
- Console error messages
- Whether DOCX upload works