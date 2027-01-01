<svg viewBox="0 0 320 270" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
	<defs>
		<radialGradient id="gecko-gold" cx="44%" cy="27%" r="75%">
			<stop stop-color="#fff594" />
			<stop offset=".55" stop-color="#ffce38" />
			<stop offset="1" stop-color="#f28a13" />
		</radialGradient>
		<linearGradient id="gecko-cream" x2="0" y2="1">
			<stop stop-color="#fffef0" />
			<stop offset="1" stop-color="#ffe9a7" />
		</linearGradient>
		<linearGradient id="gecko-metal" x2=".85" y2=".55">
			<stop stop-color="#ffbc1e" />
			<stop offset=".4" stop-color="#fffcd7" />
			<stop offset=".6" stop-color="#ffe269" />
			<stop offset="1" stop-color="#ffae18" />
		</linearGradient>
		<g id="gecko-laurel" fill="url(#gecko-metal)">
			<path d="M152 254Q50 243 39 138" stroke="#ffde78" stroke-width="2" fill="none" />
			<path
				d="M41 160Q24 145 38 118Q50 138 41 160M49 183Q28 180 20 151Q43 159 49 183M62 205Q36 204 26 180Q51 184 62 205M81 225Q51 231 38 208Q60 207 81 225M106 242Q79 255 56 234Q83 228 106 242M135 251Q113 271 83 255Q105 244 135 251"
			/>
			<path
				d="M53 190Q43 169 57 151Q66 173 53 190M68 211Q56 192 68 172Q81 191 68 211M89 231Q70 215 80 193Q96 209 89 231M113 245Q93 234 96 213Q117 226 113 245"
			/>
		</g>
		<path id="gecko-star" d="M0-12Q1-2 9 0Q1 2 0 12Q-1 2-9 0Q-1-2 0-12" />
		<path
			id="gecko-arm"
			d="M133 198Q90 200 64 162L50 159A5 5 0 1 1 53 150L61 152L53 141A5 5 0 1 1 62 136L68 147L69 136A5 5 0 1 1 78 137L78 152Q94 173 133 173Z"
		/>
		<g id="gecko-eye">
			<ellipse rx="13" ry="17" fill="#502710" />
			<ellipse cy="-3" rx="11" ry="13" fill="#321b19" />
			<circle cx="-4" cy="-7" r="5" fill="white" />
			<use href="#gecko-star" transform="translate(5 5) scale(.52)" fill="#fff4ab" />
		</g>
	</defs>

	<g class="wreath">
		<circle cx="160" cy="139" r="114" stroke="url(#gecko-metal)" stroke-width="2.5" />
		<circle
			cx="160"
			cy="139"
			r="108"
			stroke="#fff2ab"
			stroke-dasharray="1 6"
			stroke-linecap="round"
		/>
		<use href="#gecko-laurel" />
		<use href="#gecko-laurel" transform="translate(320) scale(-1 1)" />
	</g>

	<g
		class="jump"
		stroke="#904410"
		stroke-width="3.5"
		stroke-linecap="round"
		stroke-linejoin="round"
		fill="url(#gecko-gold)"
	>
		<g class="float">
			<g class="tail">
				<path
					d="M171 212Q208 226 224 197C236 172 263 186 250 206Q237 215 239 199C227 235 202 245 170 233Z"
				/>
				<path d="M220 204l9 7m-23 3 6 10" stroke="#d57916" stroke-width="6" />
			</g>
			<g class="wave"><use href="#gecko-arm" /></g>
			<g transform="translate(320) scale(-1 1)"><use href="#gecko-arm" class="wave" /></g>
			<path d="M130 151Q91 233 159 235Q229 233 190 151Z" />
			<ellipse cx="160" cy="200" rx="29" ry="31" fill="url(#gecko-cream)" stroke="none" />
			<path
				d="M151 232C153 220 130 206 119 216C104 230 135 259 148 242Z M169 232C167 220 190 206 201 216C216 230 185 259 172 242Z"
			/>
			<path d="M122 224l5-3m65 0 5 3" stroke="#fff490" />
			<g transform="rotate(-6 160 120)">
				<path
					d="M79 102Q87 55 131 66Q159 62 187 66Q231 54 241 102C280 153 216 178 160 178S40 153 79 102Z"
				/>
				<path
					d="M84 98Q94 66 123 71M193 71Q218 65 232 91"
					stroke="#fff7aa"
					stroke-width="5"
					fill="none"
				/>
				<path
					d="M86 143C90 120 132 136 160 136S230 120 234 143Q222 174 160 174T86 143"
					fill="url(#gecko-cream)"
					stroke="none"
				/>
				<g fill="#d87a15" opacity=".75" stroke="none">
					<circle cx="142" cy="85" r="5" />
					<circle cx="159" cy="91" r="4" />
					<circle cx="177" cy="83" r="5" />
					<circle cx="79" cy="118" r="5" />
					<circle cx="76" cy="130" r="3" />
					<circle cx="86" cy="110" r="3" />
					<circle cx="241" cy="118" r="5" />
					<circle cx="244" cy="130" r="3" />
					<circle cx="234" cy="110" r="3" />
				</g>
				<g fill="#ff8863" stroke="none">
					<ellipse cx="103" cy="133" rx="12" ry="6" />
					<ellipse cx="217" cy="133" rx="12" ry="6" />
				</g>
				<path d="M100 132l2-2m4 3 2-2m104 2 2-2m4 1 2-2" stroke="#ffd2a1" stroke-width="2" />
				<g stroke="#5e3017" fill="none">
					<g class="eyes" stroke="none">
						<use href="#gecko-eye" x="114" y="107" />
						<use href="#gecko-eye" x="206" y="107" />
					</g>
					<path class="smile" d="M100 113Q114 91 128 112M192 112Q206 91 220 113" stroke-width="7" />
					<path d="M151 123l2 2m14 0 2-2M122 135C132 146 146 142 160 142S188 146 198 135" />
				</g>
				<g transform="rotate(12 160 64)" fill="url(#gecko-metal)" stroke-width="2.5">
					<path d="M135 70L123 36L148 49L160 23L173 49L197 36L186 70Z" />
					<circle cx="123" cy="36" r="4" />
					<circle cx="160" cy="23" r="5" />
					<circle cx="197" cy="36" r="4" />
					<rect x="132" y="65" width="57" height="10" rx="5" />
					<path d="M160 44L167 53L160 62L153 53Z" fill="#ff764a" />
					<use href="#gecko-star" x="186" y="61" fill="white" stroke="none" />
				</g>
			</g>
		</g>
	</g>
	<use href="#gecko-star" x="160" y="253" fill="#ffffd7" />
</svg>

<style>
	svg {
		width: 100%;
		overflow: visible;
	}
	.jump,
	.wreath {
		transform-origin: 160px 235px;
	}
	.eyes {
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.wreath {
			animation: reveal 0.55s 0.4s backwards;
		}
		.jump {
			animation: jump 0.8s 0.4s backwards;
		}
		.float {
			animation: float 3s 1.2s ease-in-out infinite;
		}
		.eyes {
			animation: eyes 0.62s 0.4s steps(1) backwards;
		}
		.smile {
			animation: eyes 0.62s 0.4s steps(1, start) reverse backwards;
		}
		.tail {
			transform-origin: 188px 218px;
			animation: sway 2s 1.2s ease-in-out infinite alternate;
		}
		.wave {
			transform-origin: 76px 157px;
			animation: sway 0.85s 1.2s ease-in-out infinite alternate;
		}
	}
	@keyframes reveal {
		from {
			opacity: 0;
			transform: scale(0.7);
		}
	}
	@keyframes jump {
		0% {
			opacity: 0;
			transform: translateY(25px) scale(0.2);
		}
		25% {
			opacity: 1;
		}
		48% {
			transform: translateY(-25px) scale(1.08);
		}
		77% {
			transform: translateY(3px) scale(1.06, 0.91);
		}
		90% {
			transform: scale(0.98, 1.03);
		}
	}
	@keyframes eyes {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}
	@keyframes float {
		50% {
			transform: translateY(-6px);
		}
	}
	@keyframes sway {
		to {
			transform: rotate(9deg);
		}
	}
</style>
