import React, { useState, useRef, useCallback, useMemo } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import axios from 'axios';
import { Image as ImageIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Rich text editor with built-in photo repository image insertion.
 * When the image toolbar button is clicked, it opens a picker showing
 * photos uploaded via the admin panel instead of a local file browser.
 */
export default function RichTextEditor({ value, onChange, placeholder }) {
  const quillRef = useRef(null);
  const [showPicker, setShowPicker] = useState(false);
  const [photos, setPhotos] = useState([]);

  const openPhotoPicker = useCallback(() => {
    axios.get(`${API}/photos`, { withCredentials: true })
      .then(r => setPhotos(r.data.photos || []))
      .catch(() => {});
    setShowPicker(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const insertPhoto = useCallback((photoId) => {
    const editor = quillRef.current?.getEditor();
    if (!editor) return;
    const range = editor.getSelection(true);
    const url = `${API}/photos/${photoId}/file`;
    editor.insertEmbed(range.index, 'image', url);
    editor.setSelection(range.index + 1);
    setShowPicker(false);
  }, []);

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
    'header', 'bold', 'italic', 'underline', 'list', 'link', 'image'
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
                  onClick={() => insertPhoto(photo.id)}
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
                    {photo.description && <p className="font-body text-xs text-brand-text-muted truncate mt-0.5">{photo.description}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
