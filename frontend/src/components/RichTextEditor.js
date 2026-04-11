import React, { useState, useRef, useCallback, useMemo } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import axios from 'axios';
import { Image as ImageIcon, AlignLeft, AlignRight, Maximize2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { Button } from '../components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function RichTextEditor({ value, onChange, placeholder }) {
  const quillRef = useRef(null);
  const [showPicker, setShowPicker] = useState(false);
  const [showAlignment, setShowAlignment] = useState(false);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState(null);
  const [selectedPhotoAlt, setSelectedPhotoAlt] = useState('');
  const [photos, setPhotos] = useState([]);

  const openPhotoPicker = useCallback(() => {
    axios.get(`${API}/photos`, { withCredentials: true })
      .then(r => setPhotos(r.data.photos || []))
      .catch(() => {});
    setShowPicker(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const selectPhoto = useCallback((photo) => {
    setSelectedPhotoUrl(`${API}/photos/${photo.id}/file`);
    setSelectedPhotoAlt(photo.alt_text || photo.title || '');
    setShowPicker(false);
    setShowAlignment(true);
  }, []);

  const insertWithAlignment = useCallback((alignment) => {
    const editor = quillRef.current?.getEditor();
    if (!editor || !selectedPhotoUrl) return;
    const range = editor.getSelection(true);

    // Build an img tag with alignment class and insert as raw HTML
    let classAttr = '';
    if (alignment === 'left') classAttr = 'class="align-left"';
    else if (alignment === 'right') classAttr = 'class="align-right"';
    else classAttr = 'class="align-full"';

    const imgHtml = `<img src="${selectedPhotoUrl}" alt="${selectedPhotoAlt}" ${classAttr} />`;

    // Insert via clipboard to preserve HTML with classes
    const delta = editor.clipboard.convert({ html: imgHtml });
    editor.updateContents(delta.compose(new (editor.constructor.imports['delta'])().retain(range.index)), 'user');
    editor.setSelection(range.index + 1);

    setShowAlignment(false);
    setSelectedPhotoUrl(null);
    setSelectedPhotoAlt('');
  }, [selectedPhotoUrl, selectedPhotoAlt]);

  const insertFallback = useCallback((alignment) => {
    // Simpler fallback: insert image embed then wrap in HTML on save
    const editor = quillRef.current?.getEditor();
    if (!editor || !selectedPhotoUrl) return;
    const range = editor.getSelection(true);

    if (alignment === 'full') {
      editor.insertEmbed(range.index, 'image', selectedPhotoUrl);
    } else {
      // For left/right alignment, insert raw HTML
      const side = alignment === 'left' ? 'left' : 'right';
      const marginStyle = side === 'left' ? 'margin: 0 1.5rem 1rem 0' : 'margin: 0 0 1rem 1.5rem';
      const html = `<img src="${selectedPhotoUrl}" alt="${selectedPhotoAlt}" style="float: ${side}; width: 33%; ${marginStyle}; border-radius: 0.5rem;" />`;
      editor.clipboard.dangerouslyPasteHTML(range.index, html);
    }
    editor.setSelection(range.index + 1);

    setShowAlignment(false);
    setSelectedPhotoUrl(null);
    setSelectedPhotoAlt('');
  }, [selectedPhotoUrl, selectedPhotoAlt]);

  const modules = useMemo(() => ({
    toolbar: {
      container: [
        [{ header: [1, 2, 3, false] }],
        ['bold', 'italic', 'underline'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        ['link', 'image'],
        ['clean']
      ],
      handlers: {
        image: openPhotoPicker
      }
    }
  }), [openPhotoPicker]);

  const formats = useMemo(() => [
    'header', 'bold', 'italic', 'underline', 'list', 'link', 'image',
    'width', 'height', 'alt', 'style', 'class'
  ], []);

  return (
    <>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value || ''}
        onChange={onChange}
        modules={modules}
        formats={formats}
        placeholder={placeholder}
      />

      {/* Step 1: Pick a photo */}
      <Dialog open={showPicker} onOpenChange={setShowPicker}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Insert Image</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">
              Select a photo from the repository to insert into the editor.
            </DialogDescription>
          </DialogHeader>
          {photos.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon size={40} className="mx-auto text-brand-text-muted/30 mb-3" />
              <p className="font-body text-sm text-brand-text-muted">No photos uploaded yet.</p>
              <p className="font-body text-xs text-brand-text-muted mt-1">Go to Photos in the sidebar to upload images first.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              {photos.map(photo => (
                <button
                  key={photo.id}
                  onClick={() => selectPhoto(photo)}
                  className="rounded-xl overflow-hidden border-2 border-transparent hover:border-brand-purple hover:shadow-[0_10px_30px_rgb(153,102,153,0.15)] transition-all text-left cursor-pointer"
                >
                  <div className="aspect-video">
                    <img
                      src={`${API}/photos/${photo.id}/file`}
                      alt={photo.alt_text || photo.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-3 bg-white">
                    <p className="font-body text-sm font-medium text-brand-text truncate">{photo.title || photo.original_filename}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Step 2: Choose alignment */}
      <Dialog open={showAlignment} onOpenChange={(open) => { if (!open) { setShowAlignment(false); setSelectedPhotoUrl(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Image Alignment</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">
              Choose how the image should be positioned with the text.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {selectedPhotoUrl && (
              <img src={selectedPhotoUrl} alt="Preview" className="w-full max-h-40 object-contain rounded-xl mb-6 bg-brand-gray/20" />
            )}
            <div className="grid grid-cols-3 gap-3">
              <Button
                variant="outline"
                onClick={() => insertFallback('left')}
                className="flex flex-col items-center gap-2 h-auto py-4 hover:border-brand-purple hover:bg-brand-purple/5"
                data-testid="align-left-btn"
              >
                <AlignLeft size={24} className="text-brand-purple" />
                <span className="font-body text-xs text-brand-text">Left</span>
                <span className="font-body text-[10px] text-brand-text-muted">Text wraps right</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => insertFallback('full')}
                className="flex flex-col items-center gap-2 h-auto py-4 hover:border-brand-purple hover:bg-brand-purple/5"
                data-testid="align-full-btn"
              >
                <Maximize2 size={24} className="text-brand-purple" />
                <span className="font-body text-xs text-brand-text">Full Width</span>
                <span className="font-body text-[10px] text-brand-text-muted">No wrapping</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => insertFallback('right')}
                className="flex flex-col items-center gap-2 h-auto py-4 hover:border-brand-purple hover:bg-brand-purple/5"
                data-testid="align-right-btn"
              >
                <AlignRight size={24} className="text-brand-purple" />
                <span className="font-body text-xs text-brand-text">Right</span>
                <span className="font-body text-[10px] text-brand-text-muted">Text wraps left</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
