import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import Blog from "../models/Blogs.js";

const MAX_IMAGES = 6; // adjust as needed

const storage = multer.memoryStorage();
export const upload = multer({ storage });

/**
 * Uploads a single file buffer to Cloudinary.
 */
const uploadBufferToCloudinary = (fileBuffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: "blog" },
            (error, result) => {
                if (error) return reject(error);
                resolve({
                    imageUrl: result.secure_url,
                    publicId: result.public_id,
                    width: result.width,
                    height: result.height,
                });
            }
        );
        stream.end(fileBuffer);
    });
};

/**
 * Uploads multiple file buffers in parallel.
 */
const uploadMultipleToCloudinary = (files) => {
    return Promise.all(files.map((file) => uploadBufferToCloudinary(file.buffer)));
};

/**
 * Deletes multiple Cloudinary images by publicId. Non-fatal on individual failures.
 */
const deleteMultipleFromCloudinary = async (images = []) => {
    await Promise.all(
        images
            .filter((img) => img?.publicId)
            .map((img) =>
                cloudinary.uploader.destroy(img.publicId).catch(() => {
                    console.warn(`Could not delete old Cloudinary image: ${img.publicId}`);
                })
            )
    );
};

const parseKeywords = (value) => {
    if (Array.isArray(value)) return value;
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return String(value || "").split(",").map((k) => k.trim()).filter(Boolean);
    }
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * GET /api/blog/admin/all?search=&status=published|draft&category=&page=&limit=
 * Admin: every post (drafts included) plus summary stats for the manager page.
 */
export const getAdminPosts = async (req, res) => {
    try {
        const { search, status, category } = req.query;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 12));

        const filter = {};
        if (status === "published") filter.published = true;
        if (status === "draft") filter.published = false;
        if (category) filter.category = category;
        if (search?.trim()) {
            const rx = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [{ title: rx }, { slug: rx }, { excerpt: rx }];
        }

        const [posts, total, grouped] = await Promise.all([
            Blog.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
            Blog.countDocuments(filter),
            Blog.aggregate([
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        published: { $sum: { $cond: ["$published", 1, 0] } },
                        featured: { $sum: { $cond: ["$featured", 1, 0] } },
                        views: { $sum: { $ifNull: ["$views", 0] } },
                    },
                },
            ]),
        ]);

        const g = grouped[0] ?? { total: 0, published: 0, featured: 0, views: 0 };
        res.status(200).json({
            success: true,
            data: posts,
            stats: {
                total: g.total,
                published: g.published,
                drafts: g.total - g.published,
                featured: g.featured,
                views: g.views,
            },
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch posts", error: error.message });
    }
};

/**
 * GET /api/blog
 */
export const getAllPosts = async (req, res) => {
    try {
        const { published, category, featured } = req.query;
        // clamp paging so ?limit=0 or a huge limit can't break or dump the collection
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

        const filter = {};
        if (published !== undefined) filter.published = published === "true";
        if (category) filter.category = category;
        if (featured !== undefined) filter.featured = featured === "true";

        const posts = await Blog.find(filter)
            .sort({ date: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await Blog.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: posts,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch posts", error: error.message });
    }
};

/**
 * GET /api/blog/:slug
 */
export const getPostBySlug = async (req, res) => {
    try {
        // Drafts are hidden from the public unless ?includeDrafts=true (used by the admin edit view)
        // allow lookup by slug OR mongo _id, so /blog/<id> links work too
        const key = req.params.slug;
        const filter = /^[0-9a-fA-F]{24}$/.test(key) ? { $or: [{ slug: key }, { _id: key }] } : { slug: key };
        if (req.query.includeDrafts !== "true") filter.published = true;

        const isPublicView = req.query.includeDrafts !== "true";
        const post = isPublicView
            ? await Blog.findOneAndUpdate(filter, { $inc: { views: 1 } }, { new: true, timestamps: false })
            : await Blog.findOne(filter);

        if (!post) {
            return res.status(404).json({ success: false, message: "Post not found" });
        }

        res.status(200).json({ success: true, data: post });
    } catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch post", error: error.message });
    }
};

/**
 * POST /api/blog
 * Expects multipart/form-data with:
 *   - "images" : one or more image files (field name "images")
 *   - "imageAlts" : JSON-stringified array of alt text, one per image, same order
 *   - the rest of the post fields as regular form fields
 * Route must use: upload.array("images", MAX_IMAGES)
 */
export const createPost = async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: "At least one image file is required" });
        }

        const {
            title, slug, category, excerpt, bannerText, content, imageAlts,
            featured, topStory, metaTitle, metaDescription, keywords,
            author, published, date,
        } = req.body;

        if (!title || !slug || !category || !excerpt) {
            return res.status(400).json({
                success: false,
                message: "title, slug, category, and excerpt are required",
            });
        }

        let altsArray = [];
        try {
            altsArray = imageAlts ? JSON.parse(imageAlts) : [];
        } catch {
            return res.status(400).json({ success: false, message: "imageAlts must be a valid JSON array" });
        }

        if (altsArray.length !== req.files.length) {
            return res.status(400).json({
                success: false,
                message: `Expected ${req.files.length} alt text entries (one per image), got ${altsArray.length}`,
            });
        }

        const existing = await Blog.findOne({ slug });
        if (existing) {
            return res.status(409).json({ success: false, message: "A post with this slug already exists" });
        }

        const uploadedImages = await uploadMultipleToCloudinary(req.files);
        const images = uploadedImages.map((img, i) => ({ ...img, alt: altsArray[i] }));

        const post = await Blog.create({
            title,
            slug,
            category,
            excerpt,
            bannerText,
            content,
            date: date || Date.now(),
            featured: featured === "true" || featured === true,
            topStory: topStory === "true" || topStory === true,
            metaTitle,
            metaDescription,
            keywords: keywords ? parseKeywords(keywords) : [],
            author,
            published: published === undefined ? true : published === "true" || published === true,
            images,
        });

        res.status(201).json({ success: true, data: post });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "A post with this slug already exists" });
        }
        res.status(500).json({ success: false, message: "Failed to create post", error: error.message });
    }
};

/**
 * PUT /api/blog/:slug
 * Two ways to handle images on update:
 *   - Send new "images" files -> ALL old images are deleted and replaced with these
 *   - Send no files -> existing images are left untouched
 *   - Optionally send "keepImagePublicIds" (JSON array of publicId strings) to
 *     keep only specific existing images while adding new ones alongside them
 * Route must use: upload.array("images", MAX_IMAGES)
 */
export const updatePost = async (req, res) => {
    try {
        const post = await Blog.findOne({ slug: req.params.slug });

        if (!post) {
            return res.status(404).json({ success: false, message: "Post not found" });
        }

        const {
            title, category, excerpt, bannerText, content, imageAlts,
            featured, topStory, metaTitle, metaDescription, keywords,
            author, published, date, newSlug, keepImagePublicIds,
        } = req.body;

        if (title !== undefined) post.title = title;
        if (category !== undefined) post.category = category;
        if (excerpt !== undefined) post.excerpt = excerpt;
        if (bannerText !== undefined) post.bannerText = bannerText;
        if (content !== undefined) post.content = content;
        if (featured !== undefined) post.featured = featured === "true" || featured === true;
        if (topStory !== undefined) post.topStory = topStory === "true" || topStory === true;
        if (metaTitle !== undefined) post.metaTitle = metaTitle;
        if (metaDescription !== undefined) post.metaDescription = metaDescription;
        if (keywords !== undefined) post.keywords = parseKeywords(keywords);
        if (author !== undefined) post.author = author;
        if (published !== undefined) post.published = published === "true" || published === true;
        if (date !== undefined) post.date = date;
        if (newSlug !== undefined) post.slug = newSlug;

        // Determine which existing images survive this update
        let keptImages = post.images;
        if (keepImagePublicIds !== undefined) {
            const keepIds = JSON.parse(keepImagePublicIds);
            const toDelete = post.images.filter((img) => !keepIds.includes(img.publicId));
            await deleteMultipleFromCloudinary(toDelete);
            keptImages = post.images.filter((img) => keepIds.includes(img.publicId));
        }

        // Add any newly uploaded images
        if (req.files && req.files.length > 0) {
            let altsArray = [];
            try {
                altsArray = imageAlts ? JSON.parse(imageAlts) : [];
            } catch {
                return res.status(400).json({ success: false, message: "imageAlts must be a valid JSON array" });
            }

            if (altsArray.length !== req.files.length) {
                return res.status(400).json({
                    success: false,
                    message: `Expected ${req.files.length} alt text entries (one per new image), got ${altsArray.length}`,
                });
            }

            // If keepImagePublicIds was NOT sent, treat new files as a full replacement
            if (keepImagePublicIds === undefined) {
                await deleteMultipleFromCloudinary(post.images);
                keptImages = [];
            }

            const uploadedImages = await uploadMultipleToCloudinary(req.files);
            const newImages = uploadedImages.map((img, i) => ({ ...img, alt: altsArray[i] }));
            keptImages = [...keptImages, ...newImages];
        }

        if (keptImages.length === 0) {
            return res.status(400).json({ success: false, message: "A post needs at least one image" });
        }

        post.images = keptImages;
        post.updatedDate = Date.now();

        await post.save();

        res.status(200).json({ success: true, data: post });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "A post with this slug already exists" });
        }
        res.status(500).json({ success: false, message: "Failed to update post", error: error.message });
    }
};

/**
 * DELETE /api/blog/delete/:slug
 * Removes the post and its Cloudinary images.
 */
export const deletePost = async (req, res) => {
    try {
        const post = await Blog.findOne({ slug: req.params.slug });

        if (!post) {
            return res.status(404).json({ success: false, message: "Post not found" });
        }

        await Blog.deleteOne({ _id: post._id });
        await deleteMultipleFromCloudinary(post.images);

        res.status(200).json({ success: true, message: "Post deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Failed to delete post", error: error.message });
    }
};