import React from 'react';

type FileDropInputProps = {
  label: string;
  accept?: string;
  onFile: (file: File) => void;
};

export default function FileDropInput({ label, accept = '', onFile }: FileDropInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [highlight, setHighlight] = React.useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFile(files[0]);
  };

  return (
    <div
      className={`file-drop ${highlight ? 'is-highlight' : ''}`}
      onDragEnter={(e) => {
        e.preventDefault();
        setHighlight(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setHighlight(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setHighlight(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setHighlight(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => handleFiles(e.target.files)}
        style={{ display: 'none' }}
      />
      <button className="btn btn-primary" type="button" onClick={() => inputRef.current?.click()}>
        Escolher arquivo
      </button>
      <span>{label}</span>
      <small>Arraste e solte aqui ou clique em “Escolher arquivo”.</small>
    </div>
  );
}
