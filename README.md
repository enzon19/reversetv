<p align="center">
  <img src="./static/logo.png" alt="ReverseTV Logo" height="120px" />
  <h1 align="center">
    ReverseTV for Trakt and WeTrakr
  </h1>

  <p align="center">
    Discover other roles that each actor in a movie or series has had in other productions based on your Trakt or WeTrakr history.
    <br />
    <a href="https://reversetv.enzon19.com"><strong>Website »</strong></a>
  </p>

</p>

## Screenshots

Click an image to view full size.

<div align="center">
  <img src="https://github.com/user-attachments/assets/7cf76a2c-43f2-45d9-9282-bb5eb8214611" height="200" style="vertical-align: middle; margin: 5px;" />
  <img src="https://github.com/user-attachments/assets/0c319400-216a-4c0d-9b9c-59ee5b641510" height="200" style="vertical-align: middle; margin: 5px;" />
  <img src="https://github.com/user-attachments/assets/20853572-da65-4379-b7f1-1978a6b5207d" height="200" style="vertical-align: middle; margin: 5px;" />
  <img src="https://github.com/user-attachments/assets/61377a4d-8682-4dc7-9334-5c102292a2af" height="200" style="vertical-align: middle; margin: 5px;" />
  <img src="https://github.com/user-attachments/assets/7c043d52-34fc-4b30-9532-d1c27597e5c4" height="200" style="vertical-align: middle; margin: 5px;" />
  <img src="https://github.com/user-attachments/assets/90117bf3-fc63-4979-a1e0-34fcc1db8bb7" height="200" style="vertical-align: middle; margin: 5px;" />
</div>

## About

Ever wondered where else you've seen that actor? With ReverseTV, you can instantly discover other roles of every actor from the movies or shows you've watched based on your Trakt or WeTrakr history.

Just open any title, and ReverseTV will show a list of all the other productions each actor has been in that you already watched.

ReverseTV uses the Trakt or WeTrakr API (whichever you sign in with) to fetch your history and TMDB API to get the cast and compare datas.

## Development

To reproduce the project locally for development or contribution:

1. **Clone the repository**

   ```bash
   git clone https://github.com/enzon19/reversetv.git
   cd reversetv
   ```

2. **Create a `.env` file**

   ```bash
   PUBLIC_HOSTNAME=http://localhost:5173
   PUBLIC_TMDB_KEY=        # TMDB API read access token
   PUBLIC_TRAKT_ID=
   TRAKT_SECRET=
   WETRAKR_CLIENT_ID=
   WETRAKR_CLIENT_SECRET=
   ```

   Register these redirect URIs, replacing the host in production:

   - Trakt: `http://localhost:5173/authorized`
   - WeTrakr: `http://localhost:5173/authorized/wetrakr`

3. **Start SvelteKit project**

   ```bash
   bun install
   bun dev
   ```
