
import "./Testimonial.css";

function Testimonial() {
  return (
    <section className="testimonial-section">
      <h2>
        "Finally, everything students need — in one place!"
      </h2>

      <p className="testimonial-quote">
        "AfterUniversity helped me find a job, a flatmate,
        and even sell my old books. Super easy to use and
        perfect for students."
      </p>

      <div className="testimonial-person">
        <div className="testimonial-avatar">
          S
        </div>

        <h3>Student at University of Leeds</h3>
      </div>
    </section>
  );
}

export default Testimonial;