import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Toaster } from '../../components/ui/sonner';
import { useSettingsData } from './useSettingsData';
import { WelcomeTab, HeroImagesTab, PageContentTab, ContactTab } from './SettingsTabs';
import { PhotoPickerDialog, WelcomeImagePicker } from './PhotoPickerDialog';

export default function AdminSettings() {
  const data = useSettingsData();
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [showWelcomePhotoPicker, setShowWelcomePhotoPicker] = useState(false);
  const [showContactPhotoPicker, setShowContactPhotoPicker] = useState(false);

  const openHeroPhotoPicker = () => {
    data.loadRepoPhotos();
    setShowPhotoPicker(true);
  };

  const handleHeroPhotoSelect = (photo) => {
    data.addHeroFromRepo(photo);
    setShowPhotoPicker(false);
  };

  const handleWelcomePhotoSelect = (url) => {
    data.updateField('welcome_image_url', url);
    setShowWelcomePhotoPicker(false);
  };

  const handleContactPhotoSelect = (url) => {
    data.updateField('contact_image_url', url);
    setShowContactPhotoPicker(false);
  };

  return (
    <div data-testid="admin-settings">
      <Toaster position="top-right" />
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-light text-brand-text">Site Settings</h1>
        <Button data-testid="save-settings-btn" onClick={data.handleSave} disabled={data.saving} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <Save size={18} className="mr-2" /> {data.saving ? 'Saving...' : 'Save All'}
        </Button>
      </div>

      <Tabs defaultValue="welcome">
        <TabsList className="mb-6 flex-wrap">
          <TabsTrigger value="welcome" className="font-body">Welcome Widget</TabsTrigger>
          <TabsTrigger value="hero" className="font-body">Hero Images</TabsTrigger>
          <TabsTrigger value="about" className="font-body">About Page</TabsTrigger>
          <TabsTrigger value="events" className="font-body">Events Page</TabsTrigger>
          <TabsTrigger value="resources" className="font-body">Resources Page</TabsTrigger>
          <TabsTrigger value="contact" className="font-body">Contact Page</TabsTrigger>
        </TabsList>

        <TabsContent value="welcome">
          <WelcomeTab
            settings={data.settings}
            updateField={data.updateField}
            loadRepoPhotos={data.loadRepoPhotos}
            onOpenWelcomePhotoPicker={() => { data.loadRepoPhotos(); setShowWelcomePhotoPicker(true); }}
          />
        </TabsContent>

        <TabsContent value="hero">
          <HeroImagesTab
            heroImages={data.heroImages}
            pageHeroes={data.pageHeroes}
            addHeroByUrl={data.addHeroByUrl}
            removeHeroImage={data.removeHeroImage}
            updateHeroTitle={data.updateHeroTitle}
            assignHeroToPage={data.assignHeroToPage}
            getAssignedPages={data.getAssignedPages}
            onOpenPhotoPicker={openHeroPhotoPicker}
          />
        </TabsContent>

        <TabsContent value="about">
          <PageContentTab label="About Content" field="about_content" settings={data.settings} updateField={data.updateField} />
        </TabsContent>
        <TabsContent value="events">
          <PageContentTab label="Events Intro Text" field="events_intro" settings={data.settings} updateField={data.updateField} />
        </TabsContent>
        <TabsContent value="resources">
          <PageContentTab label="Resources Intro Text" field="resources_intro" settings={data.settings} updateField={data.updateField} />
        </TabsContent>
        <TabsContent value="contact">
          <ContactTab settings={data.settings} updateField={data.updateField} />
        </TabsContent>
      </Tabs>

      {/* Bottom Save Button */}
      <div className="flex justify-end mt-8">
        <Button data-testid="save-settings-btn-bottom" onClick={data.handleSave} disabled={data.saving} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <Save size={18} className="mr-2" /> {data.saving ? 'Saving...' : 'Save All'}
        </Button>
      </div>

      {/* Photo Picker Dialogs */}
      <PhotoPickerDialog
        open={showPhotoPicker}
        onOpenChange={setShowPhotoPicker}
        photos={data.repoPhotos}
        onSelect={handleHeroPhotoSelect}
        title="Choose from Photo Repository"
        description="Select an uploaded photo to add as a hero image."
        heroImages={data.heroImages}
      />
      <WelcomeImagePicker
        open={showWelcomePhotoPicker}
        onOpenChange={setShowWelcomePhotoPicker}
        photos={data.repoPhotos}
        onSelect={handleWelcomePhotoSelect}
      />
      <WelcomeImagePicker
        open={showContactPhotoPicker}
        onOpenChange={setShowContactPhotoPicker}
        photos={data.repoPhotos}
        onSelect={handleContactPhotoSelect}
      />
    </div>
  );
}
