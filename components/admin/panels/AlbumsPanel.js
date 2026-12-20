'use client';

import { useState, useEffect, useRef } from 'react';
import apiClient from '@/lib/apiClient';
import Image from 'next/image';
import { cloudinaryImage } from '@/lib/mediaDelivery';
import styles from './Panel.module.css';
import imageStyles from './AlbumImages.module.css';
import AdminToast, { useToast } from '../AdminToast';
import AdminConfirm, { useConfirm } from '../AdminConfirm';

const isValidImage = (file) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 10 * 1024 * 1024;

export default function AlbumsPanel() {
    const [albums, setAlbums] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const uploadLock = useRef(false);
    const [createdAlbumId, setCreatedAlbumId] = useState(null);
    const [retryBatch, setRetryBatch] = useState(null);
    const imageWorkspace = useRef(null);
    const [activeAlbumId, setActiveAlbumId] = useState(null);
    const [selectedImageIds, setSelectedImageIds] = useState([]);
    const canDeleteImages = apiClient.hasPermission('CanManageImage') && apiClient.hasPermission('CanViewMediaData');
    const activeAlbum = albums.find(album => album.id === activeAlbumId);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        albumName: '',
        description: '',
        albumYear: new Date().toISOString().split('T')[0],
        albumImage: null,
        images: [],
    });

    const { toast, notify, clearToast } = useToast();
    const { dialog, confirm, closeDialog }  = useConfirm();

    useEffect(() => { loadAlbums(); }, []);
    useEffect(() => { imageWorkspace.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); }, [activeAlbumId]);

    async function loadAlbums() {
        try {
            const data = await apiClient.getAlbums();
            setAlbums(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Failed to load albums:', error);
            setAlbums([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (uploadLock.current) return;
        const selectedFiles = [formData.albumImage, ...formData.images].filter(Boolean);
        if (selectedFiles.some((image) => !isValidImage(image))) {
            notify('error', 'Images must be JPG, PNG or WebP and no larger than 10 MB each.');
            return;
        }
        if (formData.images.length > 50) { notify('error', 'Choose up to 50 images per batch. You can add more afterwards.'); return; }
        uploadLock.current = true;
        setSaving(true);
        try {
            const formDataToSend = new FormData();
            formDataToSend.append('AlbumName', formData.albumName);
            formDataToSend.append('Description', formData.description);
            formDataToSend.append('AlbumYear', formData.albumYear);
            if (formData.albumImage) formDataToSend.append('AlbumImage', formData.albumImage);

            let albumId = createdAlbumId;
            if (!albumId) {
                const createdAlbum = await apiClient.createAlbum(formDataToSend);
                albumId = createdAlbum.id || createdAlbum.Id;
                if (!albumId) throw new Error('The album could not be identified. Refresh the album list before trying again.');
                setCreatedAlbumId(albumId);
            }
            if (formData.images.length > 0) {
                const imagesForm = new FormData();
                imagesForm.append('AlbumId', albumId);
                imagesForm.append('PictureYear', formData.albumYear);
                formData.images.forEach((image) => imagesForm.append('Images', image));
                await apiClient.uploadImages(imagesForm);
            }
            await loadAlbums();
            handleCloseModal(true);
            notify('success', 'Album created successfully!');
        } catch (error) {
            console.error('Failed to save album:', error);
            notify('error', error.message || 'Failed to save album. Please try again.');
        } finally {
            uploadLock.current = false;
            setSaving(false);
        }
    };

    const handleDelete = async (albumId) => {
        if (uploadLock.current) return;
        const yes = await confirm({
            title: 'Delete Album',
            message: 'Are you sure you want to delete this album? This action cannot be undone.',
            confirmLabel: 'Delete',
            danger: true,
        });
        if (!yes) return;

        try {
            await apiClient.deleteAlbum(albumId);
            await loadAlbums();
            notify('success', 'Album deleted.');
        } catch (error) {
            console.error('Failed to delete album:', error);
            notify('error', error.message || 'Failed to delete album. Please try again.');
        }
    };

    const handleDeleteImages = async (ids) => {
        if (uploadLock.current || !canDeleteImages || !ids.length) return;
        uploadLock.current = true;
        setSaving(true);
        try {
            const yes = await confirm({
                title: ids.length === 1 ? 'Delete image' : 'Delete selected images',
                message: `Permanently delete ${ids.length} image${ids.length === 1 ? '' : 's'} from the album and website gallery? This cannot be undone.`,
                confirmLabel: ids.length === 1 ? 'Delete image' : `Delete ${ids.length} images`,
                danger: true,
            });
            if (!yes) return;
            if (ids.length === 1) {
                await apiClient.deleteImage(ids[0]);
                setSelectedImageIds(current => current.filter(id => id !== ids[0]));
                notify('success', 'Image deleted.');
            } else {
                const result = await apiClient.deleteImages(ids);
                const removed = new Set(result.success || result.Success || []);
                setSelectedImageIds(current => current.filter(id => !removed.has(id)));
                const failures = result.failed || result.Failed || [];
                notify(failures.length ? 'error' : 'success', failures.length ? `${removed.size} deleted. ${failures.length} could not be deleted; refresh and retry.` : `${removed.size} images deleted.`);
            }
            await loadAlbums();
        } catch (error) {
            notify('error', error.message || 'Could not delete images. Please retry.');
            await loadAlbums();
        } finally {
            uploadLock.current = false;
            setSaving(false);
        }
    };

    const handleCloseModal = (force = false) => {
        if (uploadLock.current && force !== true) return;
        setCreatedAlbumId(null);
        setShowModal(false);
        setFormData({
            albumName: '',
            description: '',
            albumYear: new Date().toISOString().split('T')[0],
            albumImage: null,
            images: [],
        });
    };

    const handleAddImages = async (album, files) => {
        if (uploadLock.current) return;
        const images = Array.from(files || []);
        if (images.length === 0) return;
        if (images.some((image) => !isValidImage(image))) {
            notify('error', 'Images must be JPG, PNG or WebP and no larger than 10 MB each.');
            return;
        }
        if (images.length > 50) { notify('error', 'Choose up to 50 images per batch. You can add more afterwards.'); return; }
        uploadLock.current = true;
        setSaving(true);
        setRetryBatch(null);
        try {
            const form = new FormData();
            form.append('AlbumId', album.id);
            form.append('PictureYear', album.albumYear?.slice(0, 10) || new Date().toISOString().split('T')[0]);
            images.forEach((image) => form.append('Images', image));
            await apiClient.uploadImages(form);
            await loadAlbums();
            notify('success', `${images.length} image(s) added.`);
        } catch (error) {
            setRetryBatch({ album, images });
            notify('error', error.message || 'Failed to add images.');
        } finally {
            uploadLock.current = false;
            setSaving(false);
        }
    };

    if (loading && albums.length === 0) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner}></div>
                <p>Loading images...</p>
            </div>
        );
    }

    return (
        <div className={styles.panel}>
            <AdminToast toast={toast} onClose={clearToast} />
            <AdminConfirm dialog={dialog} onClose={closeDialog} />

            <div className={styles.panelHeader}>
                <h2>Images</h2>
                <button className={styles.addBtn} disabled={saving} onClick={() => setShowModal(true)}>
                    + Add Image Collection
                </button>
            </div>

            {retryBatch && <div role="status"><p>Images for {retryBatch.album.albumName} could not finish uploading. Retry to resume the batch.</p><button type="button" disabled={saving} className={styles.addBtn} onClick={() => handleAddImages(retryBatch.album, retryBatch.images)}>Retry image upload</button></div>}
            {albums.length === 0 ? (
                <div className={styles.empty}>
                    <p>No image collections found. Create your first one.</p>
                </div>
            ) : (
                <div className={styles.grid}>
                    {albums.map((album) => (
                        <div key={album.id} className={styles.card}>
                            <div className={styles.cardContent}>
                                <h3 className={styles.cardTitle}>{album.albumName}</h3>
                                <p className={styles.cardDescription}>{album.description}</p>
                                <p className={styles.cardDescription}>
                                    Year: {new Date(album.albumYear).getFullYear()}
                                </p>
                                <p className={styles.cardDescription}>{album.images?.length || 0} image(s)</p>
                                <div className={styles.cardActions}>
                                    <label className={styles.addBtn}>
                                        Add Images
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            multiple
                                            disabled={saving}
                                            hidden
                                            onChange={(event) => {
                                                handleAddImages(album, event.target.files);
                                                event.target.value = '';
                                            }}
                                        />
                                    </label>
                                    <button type="button" className={styles.cancelBtn} disabled={saving} onClick={() => { setActiveAlbumId(album.id); setSelectedImageIds([]); }}>
                                        Manage images
                                    </button>
                                    <button
                                        className={styles.deleteBtn}
                                        disabled={saving}
                                        onClick={() => handleDelete(album.id)}
                                    >
                                        Delete album
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {activeAlbum && <section ref={imageWorkspace} className={imageStyles.workspace} aria-label={`Images in ${activeAlbum.albumName}`}>
                <div className={imageStyles.toolbar}>
                    <div><h3>{activeAlbum.albumName}</h3><p>{activeAlbum.images.length} images · {selectedImageIds.length} selected</p></div>
                    <button type="button" className={styles.cancelBtn} disabled={saving} onClick={() => { setActiveAlbumId(null); setSelectedImageIds([]); }}>Close images</button>
                </div>
                {canDeleteImages && activeAlbum.images.length > 0 && <div className={imageStyles.toolbar}>
                    <div className={imageStyles.actions}>
                        <button type="button" className={styles.cancelBtn} disabled={saving} onClick={() => setSelectedImageIds(activeAlbum.images.map(image => image.id))}>Select all images</button>
                        <button type="button" className={styles.cancelBtn} disabled={saving || !selectedImageIds.length} onClick={() => setSelectedImageIds([])}>Clear selection</button>
                    </div>
                    <button type="button" className={styles.deleteBtn} disabled={saving || !selectedImageIds.length} onClick={() => handleDeleteImages(selectedImageIds)}>Delete selected ({selectedImageIds.length})</button>
                </div>}
                {activeAlbum.images.length === 0 ? <p>No images in this album yet.</p> : <div className={imageStyles.grid}>
                    {activeAlbum.images.map((image, index) => <article key={image.id} className={`${imageStyles.imageCard} ${selectedImageIds.includes(image.id) ? imageStyles.selected : ''}`}>
                        {image.url ? <Image loader={cloudinaryImage} width={400} height={300} sizes="(max-width: 480px) 90vw, 240px" src={image.url} alt={`Image ${index + 1} in ${activeAlbum.albumName}`} loading="lazy" className={imageStyles.preview} /> : <div className={imageStyles.placeholder}>Preview unavailable</div>}
                        <div className={imageStyles.imageActions}>
                            {canDeleteImages ? <label><input type="checkbox" checked={selectedImageIds.includes(image.id)} disabled={saving} aria-label={`Select image ${index + 1}`} onChange={event => setSelectedImageIds(current => event.target.checked ? [...current, image.id] : current.filter(id => id !== image.id))} />Image {index + 1}</label> : <span>Image {index + 1}</span>}
                            {canDeleteImages && <button type="button" className={styles.deleteBtn} disabled={saving} aria-label={`Delete image ${index + 1}`} onClick={() => handleDeleteImages([image.id])}>Delete</button>}
                        </div>
                    </article>)}
                </div>}
            </section>}

            {showModal && (
                <div className={styles.modal} onClick={handleCloseModal}>
                    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3>Add Image Collection</h3>
                            <button className={styles.closeBtn} onClick={handleCloseModal}>×</button>
                        </div>

                        <form onSubmit={handleSubmit} className={styles.form}>
                            {createdAlbumId && <p role="status">Album created. Retry to finish adding its images.</p>}
                            <fieldset disabled={saving || Boolean(createdAlbumId)} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                            <div className={styles.formGroup}>
                                <label htmlFor="albumName">Album Name *</label>
                                <input
                                    type="text" id="albumName" value={formData.albumName} required
                                    placeholder="Enter album name"
                                    onChange={(e) => setFormData({ ...formData, albumName: e.target.value })}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="description">Description *</label>
                                <textarea
                                    id="description" value={formData.description} required rows={4}
                                    placeholder="Enter album description"
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="albumYear">Album Year *</label>
                                <input
                                    type="date" id="albumYear" value={formData.albumYear} required
                                    onChange={(e) => setFormData({ ...formData, albumYear: e.target.value })}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="albumImage">Album Cover</label>
                                <input
                                    type="file" id="albumImage" accept="image/*"
                                    onChange={(e) => setFormData({ ...formData, albumImage: e.target.files?.[0] || null })}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="albumImages">Images</label>
                                <input
                                    type="file" id="albumImages" accept="image/jpeg,image/png,image/webp" multiple
                                    onChange={(e) => setFormData({ ...formData, images: Array.from(e.target.files || []) })}
                                />
                                <small>JPG, PNG or WebP; maximum 10 MB each, up to 50 images per batch.</small>
                            </div>
                            </fieldset>
                            <div className={styles.formActions}>
                                <button type="button" className={styles.cancelBtn} disabled={saving} onClick={handleCloseModal}>Cancel</button>
                                <button type="submit" className={styles.submitBtn} disabled={saving}>
                                    {saving ? 'Uploading...' : createdAlbumId ? 'Retry image upload' : 'Create collection'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
