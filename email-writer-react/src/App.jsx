import { useState } from 'react'
import './App.css'
import { Box, Button, CircularProgress, Container, FormControl, InputLabel, MenuItem, Select, TextField, Typography } from '@mui/material';
import axios from 'axios';

function App() {
  // State variables to track inputs, outputs, loading screens, and error messages
  const [emailContent, setEmailContent] = useState('');
  const [tone, setTone] = useState('');
  const [generatedReply, setGeneratedReply] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Handles clicking the "Generate Reply" button
  const handleSubmit = async () => {
    setLoading(true);
    setError(''); // Clear past errors
    
    try {
      // Connects directly to your running Spring Boot server endpoint on port 8080
      const response = await axios.post("http://localhost:8080/api/email/generate", {
        emailContent, // Matches private String emailContent in Java
        tone          // Matches private String tone in Java
      });
      
      // Saves the returned email string into state
      setGeneratedReply(typeof response.data === 'string' ? response.data : JSON.stringify(response.data));
    } catch (error) {
      // Fixed the typo 'eamil' to 'email'
      setError('Failed to generate email reply. Please try again.');
      console.error(error);
    } finally {
      setLoading(false); // Turns off the loading spinner
    }
  };

  return (
    <Container maxWidth="md" sx={{py:4}}>
      <Typography variant='h3' component="h1" gutterBottom>
        Email Reply Generator
      </Typography>

      <Box sx={{ mx: 3 }}>
        {/* Input box for pasting the email you received */}
        <TextField 
          fullWidth
          multiline
          rows={6}
          variant='outlined'
          label="Original Email Content"
          value={emailContent || ''}
          onChange={(e) => setEmailContent(e.target.value)}
          sx={{ mb:2 }}/>

          {/* Optional Tone Selection Dropdown */}
          <FormControl fullWidth sx={{ mb:2 }}>
            <InputLabel>Tone (Optional)</InputLabel>
            <Select
              value={tone || ''}
              label={"Tone (Optional)"}
              onChange={(e) => setTone(e.target.value)}>
                <MenuItem value="">None</MenuItem>
                <MenuItem value="professional">Professional</MenuItem>
                <MenuItem value="casual">Casual</MenuItem>
                <MenuItem value="friendly">Friendly</MenuItem>
            </Select>
          </FormControl>

          {/* Action Button: Disables automatically while loading or if input box is completely blank */}
          <Button
            variant='contained'
            onClick={handleSubmit}
            disabled={!emailContent || loading}
            fullWidth>
            {loading ? <CircularProgress size={24}/> : "Generate Reply"}
          </Button>
      </Box>

      {/* Renders an error message if the Spring Boot server fails or crashes */}
      {error && (
        <Typography color='error' sx={{ mt:2, mx: 3 }}>
          {error}
        </Typography>
      )}

      {/* Shows this container only when Gemini successfully generates content */}
      {generatedReply && (
       <Box sx={{ mt: 3, mx: 3}}>
          <Typography variant='h6' gutterBottom>
            Generated Reply:
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={6}
            variant='outlined'
            value={generatedReply || ''}
            slotProps={{ input: { readOnly: true } }} // Modern MUI syntax for clean read-only panels
          />
        
        {/* Copies the output text directly into your computer's clipboard */}
        <Button
          variant='outlined'
          sx={{ mt: 2 }}
          onClick={() => navigator.clipboard.writeText(generatedReply)}>
            Copy to Clipboard
        </Button>
       </Box> 
      )}
    </Container>
  )
}

export default App;