import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Context } from "../../context/Context";
import { mapPost } from "../../pages/blog/blogApi";
import "./HomeJournal.css";

const COUNT = 3; // latest posts shown on the home page

// Home-page section: the latest published posts from the Journal (blog).
// Renders nothing if there are no posts or the request fails, so the page never shows an empty box.
export default function HomeJournal() {
    const { API_URL } = useContext(Context);
    const [posts, setPosts] = useState(null); // null = loading

    useEffect(() => {
        const controller = new AbortController();
        axios
            .get(`${API_URL}/blog/getallposts`, {
                params: { published: true, limit: COUNT },
                signal: controller.signal,
            })
            .then((res) => setPosts((res.data?.data ?? []).map(mapPost)))
            .catch((err) => {
                if (!axios.isCancel(err)) setPosts([]);
            });
        return () => controller.abort();
    }, [API_URL]);

    if (posts && posts.length === 0) return null;

    return (
        <section className="hj" aria-labelledby="hj-title">
            <header className="hj__head">
                <div>
                    <p className="hj__eyebrow">The Journal</p>
                    <h2 id="hj-title">Stories from Humi's</h2>
                </div>
                <Link to="/blog" className="hj__all">
                    View all posts <span aria-hidden="true">→</span>
                </Link>
            </header>

            <div className="hj__grid">
                {posts === null
                    ? Array.from({ length: COUNT }).map((_, i) => (
                          <div className="hj__card hj__card--skeleton" key={i} aria-hidden="true">
                              <div className="hj__media" />
                              <div className="hj__line" />
                              <div className="hj__line hj__line--short" />
                          </div>
                      ))
                    : posts.map((post) => (
                          <article className="hj__card" key={post.id}>
                              <Link to={`/blog/${post.slug}`} className="hj__link">
                                  <div className="hj__media">
                                      <img src={post.image} alt={post.imageAlt} loading="lazy" />
                                  </div>
                                  <div className="hj__body">
                                      <p className="hj__meta">
                                          <span className="hj__tag">{post.category}</span>
                                          <span>{post.date}</span>
                                      </p>
                                      <h3>{post.title}</h3>
                                      <p className="hj__excerpt">{post.excerpt}</p>
                                      <span className="hj__more">
                                          Read more <span aria-hidden="true">→</span>
                                      </span>
                                  </div>
                              </Link>
                          </article>
                      ))}
            </div>
        </section>
    );
}
