import React, { useState, useRef, useCallback, useMemo } from 'react';
import ReactQuill, { Quill } from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import axios from 'axios';
import { Image as ImageIcon, AlignLeft, AlignRight, Maximize2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { Button } from '../components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Custom Image blot that preserves the style attribute (for float alignment)
const BaseImage = Quill.import('formats/image');
class StyledImage extends BaseImage {
  static create(value) {
    const node = super.create(value);
    return node;
  }
  static formats(domNode) {
    const formats = {};
    if (domNode.getAttribute('style')) formats.style = domNode.getAttribute('style');
    if (domNode.getAttribute('alt')) formats.alt = domNode.getAttribute('alt');
    return formats;
  }
  format(name, value) {
    if (name === 'style' || name === 'alt') {
      if (value) this.domNode.setAttribute(name, value);
      else this.domNode.removeAttribute(name);
    } else {
      super.format(name, value);
    }
  }
}
StyledImage.blotName = 'image';
StyledImage.tagName = 'IMG';
Quill.register(StyledImage, true);

export default function RichTextEditor({ value, onChange, placeholder }) {
  const quillRef = useRef(null);
  const [showPicker, setShowPicker] = useState(false);
  const [showAlignment, setShowAlignment] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photos, setPhotos] = useState([]);

  // Persistent map of image URL → alignment ('left' | 'right')
  // Re-applied on every onChange so Quill can't strip the styles
  const imageAlignments = useRef({});
  const lastOutput = useRef(null);

  const openPhotoPicker = useCallback(() => {
    axios.get(`${API}/photos`, { withCredentials: true })
      .then(r => setPhotos(r.data.photos || []))
      .catch(() => {});
    setShowPicker(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const selectPhoto = useCallback((photo) => {
    setSelectedPhoto(photo);
    setShowPicker(false);
    setShowAlignment(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- only uses setState, stable by definition

  // Apply stored alignment styles to all tracked images in the HTML
  const applyAlignments = useCallback((html) => {
    let result = html;
    for (const [url, alignment] of Object.entries(imageAlignments.current)) {
      if (alignment === 'full') continue;
      const escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match img tags with this URL that DON'T already have a style attribute
      const regex = new RegExp(`<img\\s+src="${escapedUrl}"(?=[^>]*>)([^>]*)>`, 'g');
      const side = alignment;
      const marginStyle = side === 'left' ? 'margin: 0 1.5rem 1rem 0;' : 'margin: 0 0 1rem 1.5rem;';
      const styleAttr = `style="float: ${side}; width: 33%; ${marginStyle} border-radius: 0.5rem;"`;
      result = result.replace(regex, (match) => {
        // If already has our style, skip
        if (match.includes('style=')) return match;
        return `<img src="${url}" ${styleAttr}>`;
      });
    }
    return result;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- reads from imageAlignments ref, no reactive deps

  const handleAlignmentChoice = useCallback((alignment) => {
    const editor = quillRef.current?.getEditor();
    if (!editor || !selectedPhoto) return;
    const range = editor.getSelection(true);
    const photoUrl = `${API}/photos/${selectedPhoto.id}/file`;

    // Track alignment for non-full images
    if (alignment !== 'full') {
      imageAlignments.current[photoUrl] = alignment;
    }

    // Insert image embed
    editor.insertEmbed(range.index, 'image', photoUrl);

    // Apply the style format directly on the blot so it shows in the editor
    if (alignment !== 'full') {
      const side = alignment;
      const marginStyle = side === 'left' ? 'margin: 0 1.5rem 1rem 0;' : 'margin: 0 0 1rem 1.5rem;';
      editor.formatText(range.index, 1, 'style', `float: ${side}; width: 33%; ${marginStyle} border-radius: 0.5rem;`);
    }

    editor.setSelection(range.index + 1);
    setShowAlignment(false);
    setSelectedPhoto(null);
  }, [selectedPhoto]);

  // Intercept every onChange: re-apply alignment styles before passing to parent
  const handleChange = useCallback((content) => {
    const styled = applyAlignments(content);
    // Prevent infinite loop: if output matches last output, skip
    if (styled === lastOutput.current) return;
    lastOutput.current = styled;
    if (onChange) onChange(styled);
  }, [onChange, applyAlignments]);

  // On initial load, scan the value for existing styled images and track them
  const initAlignments = useCallback((html) => {
    if (!html) return;
    const regex = /<img[^>]*src="([^"]*)"[^>]*style="[^"]*float:\s*(left|right)[^"]*"[^>]*>/g;
    let match;
    while ((match = regex.exec(html)) !== null) {
      imageAlignments.current[match[1]] = match[2];
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- reads from imageAlignments ref, no reactive deps

  // Parse existing alignments from the initial value on first render
  const initialized = useRef(false);
  if (!initialized.current && value) {
    initAlignments(value);
    initialized.current = true;
  }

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
    'header', 'bold', 'italic', 'underline', 'list', 'link', 'image', 'style', 'alt'
  ], []);

  return (
    <>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value || ''}
        onChange={handleChange}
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
              Select a photo from the repository to insert.
            </DialogDescription>
          </DialogHeader>
          {photos.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon size={40} className="mx-auto text-brand-text-muted/30 mb-3" />
              <p className="font-body text-sm text-brand-text-muted">No photos uploaded yet.</p>
              <p className="font-body text-xs text-brand-text-muted mt-1">Go to Photos to upload images first.</p>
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
                    <img src={`${API}/photos/${photo.id}/file`} alt={photo.alt_text || photo.title} className="w-full h-full object-cover" loading="lazy" />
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
      <Dialog open={showAlignment} onOpenChange={(open) => { if (!open) { setShowAlignment(false); setSelectedPhoto(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Image Alignment</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">
              Choose how the image sits with the surrounding text.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {selectedPhoto && (
              <img src={`${API}/photos/${selectedPhoto.id}/file`} alt="Preview" className="w-full max-h-40 object-contain rounded-xl mb-6 bg-brand-gray/20" />
            )}
            <div className="grid grid-cols-3 gap-3">
              <Button variant="outline" onClick={() => handleAlignmentChoice('left')} className="flex flex-col items-center gap-2 h-auto py-4 hover:border-brand-purple hover:bg-brand-purple/5" data-testid="align-left-btn">
                <AlignLeft size={24} className="text-brand-purple" />
                <span className="font-body text-xs text-brand-text">Left</span>
                <span className="font-body text-[10px] text-brand-text-muted">Text wraps right</span>
              </Button>
              <Button variant="outline" onClick={() => handleAlignmentChoice('full')} className="flex flex-col items-center gap-2 h-auto py-4 hover:border-brand-purple hover:bg-brand-purple/5" data-testid="align-full-btn">
                <Maximize2 size={24} className="text-brand-purple" />
                <span className="font-body text-xs text-brand-text">Full Width</span>
                <span className="font-body text-[10px] text-brand-text-muted">No wrapping</span>
              </Button>
              <Button variant="outline" onClick={() => handleAlignmentChoice('right')} className="flex flex-col items-center gap-2 h-auto py-4 hover:border-brand-purple hover:bg-brand-purple/5" data-testid="align-right-btn">
                <AlignRight size={24} className="text-brand-purple" />
                <span className="font-body text-xs text-brand-text">Right</span>
                <span className="font-body text-[10px] text-brand-text-muted">Text wraps left</span>
              </Button>
            </div>
            <p className="font-body text-[10px] text-brand-text-muted text-center mt-4">Float alignment renders on the published page.</p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
