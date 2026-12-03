export const img = (id = "img1", url = "https://res.cloudinary.com/demo/image/upload/v1/portfolio/projects/a.jpg") => ({
  _id: id, kind: "image", format: "jpg", secureUrl: url, alt: "",
});

export const pdf = (id = "pdf1") => ({
  _id: id, kind: "document", format: "pdf",
  secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/portfolio/certificates/${id}.pdf`,
});

export const result = (data, extra = {}) => ({ data, isLoading: false, error: undefined, retry: () => {}, ...extra });
