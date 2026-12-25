import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Load dataset
df = pd.read_csv("app/data.csv")

# Prepare gift information
df["features"] = (
    df["relationship"] + " " +
    df["age_group"] + " " +
    df["interest"] + " " +
    df["category"]
)

# Train TF-IDF model
vectorizer = TfidfVectorizer()
tfidf_matrix = vectorizer.fit_transform(df["features"])


def recommend_gifts(relationship, age_group, interest, budget):

    user_input = (
        relationship + " " +
        age_group + " " +
        interest
    )

    user_vector = vectorizer.transform([user_input])

    similarity = cosine_similarity(
        user_vector,
        tfidf_matrix
    ).flatten()

    results = df.copy()

    results["score"] = similarity * 100

    # Budget filtering
    results = results[results["price"] <= budget]

    # Relationship filtering
    results = results[
        results["relationship"].str.lower() == relationship.lower()
    ]

    # Sort recommendations
    results = results.sort_values(
        by="score",
        ascending=False
    )

    # Return top 5 gifts
    return results.head(5)[
        ["gift_name", "price", "category", "score"]
    ].to_dict(orient="records")