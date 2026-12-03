import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { ArrowLeft, ImagePlus, X, Loader2 } from "lucide-react";
import { Context } from "../../context/Context";
import { authHeaders, describeError } from "../../utils/auth";
import "./Blog.css";

const MAX_IMAGES = 6;
const CATEGORIES = ["News", "Guides", "Behind the Scenes", "Product Launch", "Lifestyle"];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EMPTY_FORM = {
  title: "",
  slug: "",
  category: "News",
  excerpt: "",
  bannerText: "",
  content: "",
  metaTitle: "",
  metaDescription: "",
  keywords: "",
  featured: false,
  topStory: false,
  published: true,
};

const slugify = (title) =>
  title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function Blog() {
  const { API_URL } = useContext(Context);
  const { slug: editSlug } = useParams(); // present on /blog/edit/:slug
  const isEdit = Boolean(editSlug);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [existing, setExisting] = useState([]); // images already stored on the post (edit mode)
  const [images, setImages] = useState([]); // newly added: [{ file, preview, alt }]
  const [slugTouched, setSlugTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // ---- load the post when editing ----
  useEffect(() => {
    if (!isEdit) return undefined;
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await axios.get(`${API_URL}/api/blog/get/${encodeURIComponent(editSlug)}`, {
          params: { includeDrafts: true },
          signal: controller.signal,
        });
        const p = res.data.data;
        setForm({
          title: p.title ?? "",
          slug: p.slug ?? "",
          category: p.category ?? "News",
          excerpt: p.excerpt ?? "",
          bannerText: p.bannerText ?? "",
          content: p.content ?? "",
          metaTitle: p.metaTitle ?? "",
          metaDescription: p.metaDescription ?? "",
          keywords: (p.keywords ?? []).join(", "),
          featured: !!p.featured,
          topStory: !!p.topStory,
          published: p.published !== false,
        });
        setExisting(p.images ?? []);
        setSlugTouched(true);
      } catch (err) {
        if (axios.isCancel(err)) return;
        setLoadError(err.response?.data?.message || "Couldn't load this post.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [API_URL, editSlug, isEdit]);

  // free object URLs on unmount
  useEffect(() => () => images.forEach((i) => URL.revokeObjectURL(i.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const totalImages = existing.length + images.length;

  const words = useMemo(() => form.content.trim().split(/\s+/).filter(Boolean).length, [form.content]);
  const readingTime = Math.max(1, Math.ceil(words / 200));

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleTitleChange = (e) => {
    const title = e.target.value;
    setForm((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }));
  };

  const handleImagesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (totalImages + files.length > MAX_IMAGES) {
      toast.error(`You can have up to ${MAX_IMAGES} images per post.`);
      e.target.value = "";
      return;
    }

    setImages((prev) => [
      ...prev,
      ...files.map((file) => ({ file, preview: URL.createObjectURL(file), alt: "" })),
    ]);
    e.target.value = "";
  };

  const handleAltChange = (index, value) =>
    setImages((prev) => prev.map((img, i) => (i === index ? { ...img, alt: value } : img)));

  const removeImage = (index) =>
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });

  const removeExisting = (publicId) => setExisting((prev) => prev.filter((i) => i.publicId !== publicId));

  const validate = () => {
    const errors = {};
    if (!form.title.trim()) errors.title = "Title is required.";
    if (!form.slug.trim()) errors.slug = "Slug is required.";
    else if (!SLUG_RE.test(form.slug.trim())) errors.slug = "Use lowercase letters, numbers and single hyphens only.";
    if (!form.excerpt.trim()) errors.excerpt = "Excerpt is required.";
    if (totalImages === 0) errors.images = "Add at least one image.";
    else if (images.some((img) => !img.alt.trim())) errors.images = "Every new image needs alt text.";
    return errors;
  };

  const buildFormData = () => {
    const formData = new FormData();

    images.forEach((img) => formData.append("images", img.file));
    if (images.length) formData.append("imageAlts", JSON.stringify(images.map((img) => img.alt.trim())));

    const keywordsArray = form.keywords.split(",").map((k) => k.trim()).filter(Boolean);

    Object.entries(form).forEach(([key, value]) => {
      if (key === "keywords") formData.append("keywords", JSON.stringify(keywordsArray));
      else if (key === "slug") {
        // on update the backend reads the post by the URL slug and renames via newSlug
        if (!isEdit) formData.append("slug", value.trim());
        else if (value.trim() !== editSlug) formData.append("newSlug", value.trim());
      } else formData.append(key, value);
    });

    if (isEdit) formData.append("keepImagePublicIds", JSON.stringify(existing.map((i) => i.publicId)));

    return formData;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error("Fix the highlighted fields first.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = buildFormData();

      if (isEdit) {
        await axios.put(`${API_URL}/api/blog/update/${encodeURIComponent(editSlug)}`, formData, {
          headers: { ...authHeaders() },
        });
        toast.success("Post updated.");
        navigate("/blog");
      } else {
        await axios.post(`${API_URL}/api/blog/create`, formData, { headers: { ...authHeaders() } });
        toast.success(form.published ? "Post published." : "Draft saved.");
        navigate("/blog");
      }
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="blog-form-page">
        <p className="blog-state"><Loader2 size={18} className="spin" /> Loading post…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="blog-form-page">
        <p className="blog-state blog-state--error">{loadError}</p>
        <Link to="/blog" className="btn"><ArrowLeft size={15} /> Back to posts</Link>
      </div>
    );
  }

  return (
    <div className="blog-form-page">
      <Link to="/blog" className="blog-back"><ArrowLeft size={15} /> All posts</Link>

      <header className="blog-form-page__header">
        <p className="blog-form-page__kicker">Journal</p>
        <h1 className="blog-form-page__title">{isEdit ? "Edit entry" : "New entry"}</h1>
        <p className="blog-form-page__subtitle">
          {isEdit
            ? "Update this post. Changes go live on the storefront as soon as you save."
            : "Write and publish a post to the Humi's Fragrance journal."}
        </p>
      </header>

      <form className="blog-form" onSubmit={handleSubmit} noValidate>
        <section className="blog-form__section">
          <label className="field">
            <span className="field__label">Title</span>
            <input
              className={`field__input ${fieldErrors.title ? "field__input--error" : ""}`}
              name="title"
              value={form.title}
              onChange={handleTitleChange}
              maxLength={150}
              placeholder="The alchemy of gold & glass"
            />
            <span className="field__hint">{form.title.length}/150</span>
            {fieldErrors.title && <span className="field__error">{fieldErrors.title}</span>}
          </label>

          <label className="field">
            <span className="field__label">Slug</span>
            <input
              className={`field__input ${fieldErrors.slug ? "field__input--error" : ""}`}
              name="slug"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                handleChange(e);
              }}
              placeholder="the-alchemy-of-gold-and-glass"
            />
            <span className="field__hint">humisfragrance.com/blog/{form.slug || "your-slug"}</span>
            {isEdit && form.slug !== editSlug && (
              <span className="field__hint field__hint--warn">Changing the slug breaks existing links to this post.</span>
            )}
            {fieldErrors.slug && <span className="field__error">{fieldErrors.slug}</span>}
          </label>

          <label className="field">
            <span className="field__label">Category</span>
            <select className="field__input field__input--select" name="category" value={form.category} onChange={handleChange}>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field__label">Excerpt</span>
            <textarea
              className={`field__input field__input--textarea ${fieldErrors.excerpt ? "field__input--error" : ""}`}
              name="excerpt"
              value={form.excerpt}
              onChange={handleChange}
              maxLength={300}
              rows={3}
              placeholder="A short summary shown in previews and search results."
            />
            <span className="field__hint">{form.excerpt.length}/300</span>
            {fieldErrors.excerpt && <span className="field__error">{fieldErrors.excerpt}</span>}
          </label>

          <label className="field">
            <span className="field__label">Banner text <em>(optional)</em></span>
            <input
              className="field__input"
              name="bannerText"
              value={form.bannerText}
              onChange={handleChange}
              maxLength={400}
              placeholder="Short line shown on the featured banner"
            />
          </label>

          <label className="field">
            <span className="field__label">Content</span>
            <textarea
              className="field__input field__input--textarea field__input--tall"
              name="content"
              value={form.content}
              onChange={handleChange}
              rows={12}
              placeholder="Write the full post here. Leave a blank line between paragraphs."
            />
            <span className="field__hint">{words} words · ~{readingTime} min read</span>
          </label>
        </section>

        <hr className="blog-form__divider" />

        <section className="blog-form__section">
          <div className="field">
            <span className="field__label">Images ({totalImages}/{MAX_IMAGES}) — first image is the cover</span>
            <label className="dropzone">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImagesChange}
                className="dropzone__input"
              />
              <ImagePlus size={22} />
              <span className="dropzone__text">Click to choose images, or drag files here</span>
              <span className="dropzone__hint">JPG, PNG, or WebP</span>
            </label>
            {fieldErrors.images && <span className="field__error">{fieldErrors.images}</span>}
          </div>

          {(existing.length > 0 || images.length > 0) && (
            <ul className="image-strip">
              {existing.map((img, i) => (
                <li className="image-strip__item" key={img.publicId || img.imageUrl}>
                  <img className="image-strip__thumb" src={img.imageUrl} alt={img.alt} />
                  <span className="image-strip__alt image-strip__alt--static">
                    {i === 0 && <b className="image-strip__cover">Cover</b>} {img.alt}
                  </span>
                  <button
                    type="button"
                    className="image-strip__remove"
                    onClick={() => removeExisting(img.publicId)}
                    aria-label={`Remove image ${i + 1}`}
                  >
                    <X size={14} /> Remove
                  </button>
                </li>
              ))}
              {images.map((img, i) => (
                <li className="image-strip__item" key={img.preview}>
                  <img className="image-strip__thumb" src={img.preview} alt="" />
                  <input
                    className="image-strip__alt"
                    placeholder="Describe this image (alt text)"
                    value={img.alt}
                    onChange={(e) => handleAltChange(i, e.target.value)}
                  />
                  <button
                    type="button"
                    className="image-strip__remove"
                    onClick={() => removeImage(i)}
                    aria-label={`Remove new image ${i + 1}`}
                  >
                    <X size={14} /> Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <hr className="blog-form__divider" />

        <section className="blog-form__section">
          <p className="blog-form__section-title">Search appearance</p>

          <label className="field">
            <span className="field__label">Meta title</span>
            <input
              className="field__input"
              name="metaTitle"
              value={form.metaTitle}
              onChange={handleChange}
              maxLength={60}
              placeholder="Shown as the blue link in Google"
            />
            <span className="field__hint">{form.metaTitle.length}/60</span>
          </label>

          <label className="field">
            <span className="field__label">Meta description</span>
            <textarea
              className="field__input field__input--textarea"
              name="metaDescription"
              value={form.metaDescription}
              onChange={handleChange}
              rows={2}
              maxLength={160}
              placeholder="Shown under the title in Google's results"
            />
            <span className="field__hint">{form.metaDescription.length}/160</span>
          </label>

          <label className="field">
            <span className="field__label">Keywords</span>
            <input
              className="field__input"
              name="keywords"
              value={form.keywords}
              onChange={handleChange}
              placeholder="perfume bottle design, artisanal flacon"
            />
            <span className="field__hint">Separate with commas</span>
          </label>
        </section>

        <hr className="blog-form__divider" />

        <section className="blog-form__section blog-form__section--row">
          <label className="toggle">
            <input type="checkbox" name="featured" checked={form.featured} onChange={handleChange} />
            <span className="toggle__track"><span className="toggle__thumb" /></span>
            <span>Featured</span>
          </label>

          <label className="toggle">
            <input type="checkbox" name="topStory" checked={form.topStory} onChange={handleChange} />
            <span className="toggle__track"><span className="toggle__thumb" /></span>
            <span>Top story</span>
          </label>

          <label className="toggle">
            <input type="checkbox" name="published" checked={form.published} onChange={handleChange} />
            <span className="toggle__track"><span className="toggle__thumb" /></span>
            <span>{form.published ? "Published" : "Draft (hidden from the store)"}</span>
          </label>
        </section>

        <div className="blog-form__actions">
          <Link to="/blog" className="btn">Cancel</Link>
          <button type="submit" className="button button--primary" disabled={submitting}>
            {submitting ? "Saving…" : isEdit ? "Save changes" : form.published ? "Publish post" : "Save draft"}
          </button>
        </div>
      </form>
    </div>
  );
}
