import React from 'react';
import { handleImportData } from './services/handleImportData';
import Button from './ui/button';

const ImportButton: React.FC = () => {
  const handleClick = async () => {
    try {
      await handleImportData();
      alert('Data imported successfully');
    } catch (error) {
      alert('Error importing data');
    }
  };

  return (
    <Button onClick={handleClick} variant="primary">
      Import Data
    </Button>
  );
};

export default ImportButton;