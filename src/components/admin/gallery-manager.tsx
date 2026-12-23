"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

type Album = { id: string; slug: string; translations: { locale: string; field: string; value: string }[] };
type Asset = { id: string; filename: string; contentType: string; url: string };
type AlbumImage = Asset;

export function GalleryManager() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState("");
  const [albumImages, setAlbumImages] = useState<AlbumImage[]>([]);
  const [selectedMedia, setSelectedMedia] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/gallery").then((response) => response.ok ? response.json() : []).then((rows: Album[]) => {
      setAlbums(rows);
      if (rows[0]) setSelectedAlbum(rows[0].id);
    });
    fetch("/api/admin/media").then((response) => response.ok ? response.json() : []).then(setAssets);
  }, []);

  useEffect(() => {
    if (!selectedAlbum) return;
    let active = true;
    fetch(`/api/admin/gallery/${selectedAlbum}`).then((response) => response.ok ? response.json() : null).then((album) => {
      if (active) setAlbumImages(album?.images ?? []);
    });
    return () => { active = false; };
  }, [selectedAlbum]);

  async function attach() {
    if (!selectedAlbum || !selectedMedia.length) return;
    setBusy(true);
    const results = await Promise.all(selectedMedia.map((mediaId) => fetch(`/api/admin/gallery/${selectedAlbum}/media`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mediaId }),
    })));
    if (results.every((response) => response.ok)) {
      setMessage(`${results.length} image${results.length === 1 ? "" : "s"} added to album.`);
      setSelectedMedia([]);
      const response = await fetch(`/api/admin/gallery/${selectedAlbum}`);
      if (response.ok) setAlbumImages((await response.json()).images);
    } else setMessage("Some images could not be added.");
    setBusy(false);
  }

  async function remove(image: AlbumImage) {
    if (!selectedAlbum || !window.confirm(`Remove ${image.filename} from this album?`)) return;
    const response = await fetch(`/api/admin/gallery/${selectedAlbum}/media?mediaId=${image.id}`, { method: "DELETE" });
    if (response.ok) setAlbumImages((current) => current.filter((item) => item.id !== image.id));
  }

  const titleOf = (album: Album) => album.translations.find((item) => item.locale === "en" && item.field === "title")?.value ?? album.slug;
  return <section className="gallery-attachments"><div className="gallery-attachments-heading"><div><p className="eyebrow">ALBUM CONTENT</p><h2>Arrange garden photographs.</h2><p>Select an album, then attach images already in your media library.</p></div><select value={selectedAlbum} onChange={(event) => setSelectedAlbum(event.target.value)} aria-label="Choose an album"><option value="">Choose an album</option>{albums.map((album) => <option value={album.id} key={album.id}>{titleOf(album)}</option>)}</select></div><div className="gallery-attach-layout"><div className="gallery-library"><div className="panel-heading"><div><h2>Media library</h2><p>{assets.length} available images</p></div><button className="button button-forest" type="button" onClick={attach} disabled={busy || !selectedAlbum || !selectedMedia.length}><ImagePlus size={16} />{busy ? "Adding…" : `Add selected (${selectedMedia.length})`}</button></div><div className="gallery-library-grid">{assets.map((asset) => <label className="gallery-library-item" key={asset.id}><input type="checkbox" checked={selectedMedia.includes(asset.id)} onChange={(event) => setSelectedMedia((current) => event.target.checked ? [...current, asset.id] : current.filter((id) => id !== asset.id))} /><div><Image src={asset.url} alt={asset.filename} fill sizes="120px" /></div><span title={asset.filename}>{asset.filename}</span></label>)}{assets.length === 0 && <p className="empty-admin">Upload images in the Media library first.</p>}</div>{message && <p className="form-feedback" role="status">{message}</p>}</div><div className="gallery-current"><h2>In this album <span>{albumImages.length}</span></h2><div className="gallery-current-grid">{albumImages.map((image) => <figure key={image.id}><Image src={image.url} alt={image.filename} fill sizes="150px" /><button type="button" onClick={() => remove(image)} aria-label={`Remove ${image.filename}`}><Trash2 size={14} /></button></figure>)}</div>{!albumImages.length && <p className="empty-admin">No photographs in this album yet.</p>}</div></div></section>;
}