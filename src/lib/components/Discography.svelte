<script lang="ts">
  type Track = {
    title: string;
    duration: string;
    image: string;
  };

  const tracks: Track[] = [
    { title: "Dil Ki Aag", duration: "3:45", image: "/images/albumart-temp.png" },
    { title: "Dil Ki Aag", duration: "3:45", image: "/images/albumart-temp.png" },
    { title: "Sukoon", duration: "3:01", image: "/images/albumart-temp.png" },
    { title: "Sukoon", duration: "3:01", image: "/images/albumart-temp.png" },
    { title: "RAJA BETA", duration: "2:32", image: "/images/albumart-temp.png" },
    { title: "RAJA BETA", duration: "2:32", image: "/images/albumart-temp.png" },
    { title: "Wish The Best", duration: "3:03", image: "/images/albumart-temp.png" },
    { title: "Wish The Best", duration: "3:03", image: "/images/albumart-temp.png" },
    { title: "Remember", duration: "2:28", image: "/images/albumart-temp.png" },
  ];
</script>

<div class="w-[1440px] h-screen flex justify-evenly items-center border-2 border-red-900">
  <div class="w-[700px] h-auto flex flex-col justify-around items-center">
    <div class="w-[700px] h-auto flex flex-row justify-around items-center">
      <!-- card 1 -->
      <div class="spotifyCard bg-white h-[284px] w-[255px] flex flex-col justify-end items-start rounded">
        <div class="bg-orange-300 h-[225px] w-[225px] rounded p-[10px] mx-auto"></div>
        <div class="trackName text-black text-base p-[10px] px-4">
          Track Name
        </div>
      </div>
      <!-- card 1 -->
      <div class="spotifyCard bg-white h-[284px] w-[255px] flex flex-col justify-end items-start rounded">
        <div class="bg-orange-300 h-[225px] w-[225px] rounded p-[10px] mx-auto"></div>
        <div class="trackName text-black text-base p-[10px] px-4">
          Track Name
        </div>
      </div>
    </div>

    <div class="flex flex-row justify-around items-center p-10">
      NEW RELEASE
    </div>
  </div>

  <!-- tracklist -->
  <div class="w-[700px] h-auto flex flex-col justify-center items-center">
    <div class="w-[700px] text-white p-6 max-w-md mx-auto rounded-lg shadow-lg">
      <h2 class="text-center text-lg font-semibold mb-4">tracklist</h2>
      <ul class="space-y-3">
        {#each tracks as track, index (index)}
          <li class="flex items-center bg-gray-800 p-3 rounded-lg shadow">
            <img src={track.image} alt={track.title} class="w-10 h-10 rounded-lg mr-3" />
            <div class="flex-1">
              <p class="text-sm font-medium">{track.title}</p>
            </div>
            <span class="text-xs text-gray-400">{track.duration}</span>
          </li>
        {/each}
      </ul>
    </div>
  </div>
</div>
