# Interview Auto-Start Fix

## Problem
After uploading PDF or Word documents, candidates were stuck in "PENDING" status instead of automatically starting interviews, even though all required fields (name, email, phone) were extracted correctly.

## Root Cause
The issue was that the candidate status was not being updated when the interview started:

1. Candidate was created with status: 'pending'
2. Interview session was created with status: 'not-started' 
3. No code updated the candidate status to 'in-progress' when interview began

## Solution Applied

### 1. Updated `createCandidateAndStartInterview` function
- Added `dispatch(updateCandidate({ id: candidate.id, status: 'in-progress' }))` after creating candidate
- Added comprehensive console logging for debugging

### 2. Fixed Interview Session Status
- Changed initial interview session status from 'not-started' to 'in-progress'
- Added debugging logs to track session creation

### 3. Enhanced Debugging
- Added console logs throughout the process to track:
  - Resume parsing results
  - Validation outcomes
  - Candidate creation
  - Interview session startup

## Expected Behavior Now
1. User uploads PDF/Word resume
2. Contact info is extracted (name, email, phone)
3. If all fields are present:
   - Candidate is created with status 'pending'
   - Interview session is created with status 'in-progress'
   - Candidate status is immediately updated to 'in-progress'
   - First question is displayed
   - Timer starts
4. Interview shows as active, not pending

## Testing
Access the app at `http://localhost:5174/` and upload a resume file. The interview should start immediately if all required fields are extracted.