import {
  FaTree,
  FaTint,
  FaBook,
  FaPaw
} from "react-icons/fa";
import { Link } from "react-router-dom";

const Categories = () => {

  const categories = [
    {
      title: "Environment",
      icon: <FaTree />,
      color: "#10b981"
    },
    {
      title: "Blood Donation",
      icon: <FaTint />,
      color: "#ef4444"
    },
    {
      title: "Education",
      icon: <FaBook />,
      color: "#3b82f6"
    },
    {
      title: "Animal Welfare",
      icon: <FaPaw />,
      color: "#f59e0b"
    }
  ];

  return (

    <section
      className="py-5 bg-white"
    >

      <div className="container">

        <h2
          className="
          text-center
          fw-bold
          mb-5
          "
        >
          Volunteer Categories
        </h2>

        <div className="row">

          {
            categories.map(
              (category, index) => (

                <div
                  key={index}
                  className="
                  col-md-3
                  mb-4
                  "
                >

                  <Link
                    to={`/events?category=${encodeURIComponent(category.title)}`}
                    className="
                    card
                    border-0
                    shadow-sm
                    text-center
                    p-4
                    h-100
                    text-decoration-none
                    text-reset
                    "
                    style={{
                      borderRadius:
                      "20px",
                      transition: "transform 160ms ease, box-shadow 160ms ease"
                    }}
                    aria-label={`View ${category.title} events`}
                  >

                    <div
                      style={{
                        fontSize: "50px",
                        color:
                        category.color
                      }}
                    >

                      {category.icon}

                    </div>

                    <h5
                      className="
                      mt-3
                      fw-bold
                      "
                    >

                      {category.title}

                    </h5>

                  </Link>

                </div>

              )
            )
          }

        </div>

      </div>

    </section>

  );
};

export default Categories;