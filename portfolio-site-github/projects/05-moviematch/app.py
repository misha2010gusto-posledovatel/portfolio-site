import json
import os
import random

import requests
import streamlit as st
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("TMDB_TOKEN")
API_URL = "https://api.themoviedb.org/3/discover/movie"
POSTER_BASE = "https://image.tmdb.org/t/p/w500"

# Файл для избранного лежит рядом с app.py.
FAVORITES_FILE = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "favorites.json"
)

MOODS = {
    "😂 Хочу посмеяться": "35",
    "😱 Хочу страшное": "27|53",
    "❤️ Хочу романтику": "10749",
    "🚀 Хочу приключения": "12|28",
    "🤯 Хочу подумать": "18|9648|878",
    "😌 Что-нибудь лёгкое": "35|10751|16"
}

STYLE = """
<style>
.stApp {
    background-color: #120a0a;
}
header[data-testid="stHeader"] {
    background-color: #0d0606;
    border-bottom: 1px solid #5a1d22;
}
h1, h2, h3 {
    font-family: Georgia, 'Times New Roman', serif !important;
    color: #f1dfc8 !important;
}
h1 {
    border-bottom: 1px solid #5a1d22;
    padding-bottom: 0.4rem;
}
h3 {
    font-style: italic;
}
div.stButton > button[kind="primary"],
button[data-testid="stBaseButton-primary"] {
    background-color: #9b1c24;
    color: #f8ead6;
    border: 1px solid #c2353d;
    border-radius: 4px;
}
div.stButton > button[kind="primary"]:hover,
button[data-testid="stBaseButton-primary"]:hover {
    background-color: #b3262e;
    border-color: #d94a52;
    color: #ffffff;
}
[data-testid="stColumn"],
[data-testid="column"] {
    background-color: #1c1010;
    border: 1px solid #4a1a1e;
    border-radius: 4px;
    padding: 12px;
}
[data-testid="stImage"] img {
    border-radius: 4px;
}
hr {
    border-color: #5a1d22 !important;
}
</style>
"""


def get_movies(mood, company, min_rating, year_from):
    if not TOKEN:
        raise ValueError("Не найден TMDB_TOKEN в файле .env")

    genres = MOODS[mood]

    # Для семейного просмотра делаем отдельное безопасное правило.
    if company == "👨‍👩‍👧 С семьёй":
        genres = "10751|16"

    headers = {
        "Authorization": f"Bearer {TOKEN}",
        "accept": "application/json"
    }

    params = {
        "language": "ru-RU",
        "sort_by": "popularity.desc",
        "include_adult": "false",
        "with_genres": genres,
        "vote_average.gte": min_rating,
        "vote_count.gte": 200,
        "primary_release_date.gte": f"{year_from}-01-01"
    }

    response = requests.get(
        API_URL,
        headers=headers,
        params=params,
        timeout=10
    )

    response.raise_for_status()

    data = response.json()

    movies = data.get("results", [])
    random.shuffle(movies)

    return movies[:3], data


# ---------- PRO: избранное ----------

def load_favorites():
    """Читает избранное из favorites.json. Если файла нет — пустой словарь."""
    if not os.path.exists(FAVORITES_FILE):
        return {}

    try:
        with open(FAVORITES_FILE, "r", encoding="utf-8") as file:
            movies = json.load(file)

        return {movie["id"]: movie for movie in movies}

    except (OSError, ValueError, KeyError, TypeError):
        # Файл повреждён или пустой — начинаем с чистого списка.
        return {}


def save_favorites(favorites):
    """Записывает избранное в favorites.json."""
    with open(FAVORITES_FILE, "w", encoding="utf-8") as file:
        json.dump(
            list(favorites.values()),
            file,
            ensure_ascii=False,
            indent=2
        )


def toggle_favorite(movie):
    """Добавляет фильм в избранное или убирает, если он там уже есть."""
    favorites = st.session_state.favorites
    movie_id = movie["id"]

    if movie_id in favorites:
        del favorites[movie_id]
    else:
        favorites[movie_id] = movie

    save_favorites(favorites)


def render_movie(movie, key_prefix):
    """Рисует карточку фильма с кнопкой-сердечком."""
    poster_path = movie.get("poster_path")

    if poster_path:
        st.image(
            POSTER_BASE + poster_path,
            width=250
        )

    st.subheader(movie.get("title", "Без названия"))

    release_date = movie.get("release_date", "дата неизвестна")

    st.write(
        f"⭐ {movie.get('vote_average', 0):.1f} "
        f"· {release_date[:4]}"
    )

    overview = movie.get("overview")

    st.write(
        overview
        if overview
        else "Описание отсутствует."
    )

    is_favorite = movie["id"] in st.session_state.favorites

    st.button(
        "❤️ В избранном" if is_favorite else "🤍 В избранное",
        key=f"{key_prefix}_{movie['id']}",
        on_click=toggle_favorite,
        args=(movie,)
    )


st.set_page_config(
    page_title="MovieMatch",
    page_icon="🎬",
    layout="wide"
)

st.markdown(STYLE, unsafe_allow_html=True)

# Память приложения между нажатиями кнопок.
if "favorites" not in st.session_state:
    st.session_state.favorites = load_favorites()

if "movies" not in st.session_state:
    st.session_state.movies = []

if "raw_data" not in st.session_state:
    st.session_state.raw_data = None

if "searched" not in st.session_state:
    st.session_state.searched = False

st.title("🎬 MovieMatch")
st.write("Выбери настроение — получи фильмы из реального API.")

tab_search, tab_favorites = st.tabs(["🎬 Подбор", "❤️ Избранное"])

with tab_search:
    mood = st.selectbox(
        "Какое настроение?",
        list(MOODS.keys())
    )

    company = st.radio(
        "С кем смотрим?",
        [
            "👤 Один / одна",
            "❤️ Вдвоём",
            "👨‍👩‍👧 С семьёй",
            "🎉 С друзьями"
        ],
        horizontal=True
    )

    min_rating = st.slider(
        "Минимальный рейтинг",
        min_value=5.0,
        max_value=9.0,
        value=7.0,
        step=0.1
    )

    year_from = st.number_input(
        "Фильмы не старше года",
        min_value=1980,
        max_value=2026,
        value=2010,
        step=1
    )

    if st.button("🎬 Подобрать фильмы", type="primary"):
        st.session_state.searched = False

        try:
            movies, raw_data = get_movies(
                mood,
                company,
                min_rating,
                int(year_from)
            )

            st.session_state.movies = movies
            st.session_state.raw_data = raw_data
            st.session_state.searched = True

        except requests.exceptions.HTTPError as error:
            status = error.response.status_code

            if status == 401:
                st.error(
                    "Ошибка 401. Проверь TMDB_TOKEN."
                )
            elif status == 429:
                st.error(
                    "Ошибка 429. Слишком много запросов. "
                    "Попробуй позже."
                )
            else:
                st.error(
                    f"API вернул ошибку: {status}"
                )

        except requests.exceptions.RequestException:
            st.error(
                "Не удалось подключиться к API. "
                "Проверь интернет и попробуй ещё раз."
            )

        except Exception as error:
            st.error(f"Ошибка: {error}")

    # Результаты показываем из памяти, а не только в момент нажатия
    # кнопки, иначе они пропадут после клика по сердечку.
    if st.session_state.searched:
        movies = st.session_state.movies

        if not movies:
            st.warning(
                "Ничего не найдено. "
                "Попробуй снизить рейтинг или изменить фильтры."
            )
        else:
            columns = st.columns(len(movies))

            for column, movie in zip(columns, movies):
                with column:
                    render_movie(movie, "search")

            with st.expander("🔍 Посмотреть сырой ответ API"):
                st.json(st.session_state.raw_data["results"][:3])

with tab_favorites:
    favorites = list(st.session_state.favorites.values())

    st.write(f"Фильмов в избранном: {len(favorites)}")

    if not favorites:
        st.info(
            "Пока пусто. Нажми 🤍 у фильма, "
            "чтобы добавить его сюда."
        )
    else:
        for start in range(0, len(favorites), 3):
            row = favorites[start:start + 3]
            columns = st.columns(3)

            for column, movie in zip(columns, row):
                with column:
                    render_movie(movie, "fav")

st.divider()

st.caption(
    "This product uses the TMDB API "
    "but is not endorsed or certified by TMDB."
)
