// Keep the app shell, active modules and classroom assets ready for offline use.
const scope = self.registration.scope;
const cachePrefix = `tymm-fizik:${scope}:`;
// Change this revision whenever a precached file changes.
const cacheName = `${cachePrefix}9.46.236`;
const OFFLINE_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.ico',
  './css/studio.css',
  './css/catalog.css',
  './css/studio-responsive.css',
  './css/studio-presentation.css',
  './css/studio-experiment.css',
  './css/home-tf7.css',
  './css/home-optik.css',
  './css/student-home.css',
  './css/zirve.css',
  './css/zirve-shell.css',
  './vendor/fonts/archivo-latin-standard-normal.woff2',
  './vendor/fonts/archivo-latin-ext-standard-normal.woff2',
  './css/home-city-webgl.css',
  './css/workspace-tf7.css',
  './css/workspace-precision.css',
  './css/zirve-workspace.css',
  './src/core/workspace_precision.js',
  './css/sandbox.css',
  './css/sandbox_circuit.css',
  './vendor/three-lab-bundle.js',
  './vendor/Three-LICENSE.txt',
  './vendor/decoders/meshopt/meshopt_decoder.js',
  './assets/offline-media.json',
  './assets/audio/ekin/all.mp3',
  './assets/audio/ekin/9.mp3',
  './assets/audio/ekin/10.mp3',
  './assets/audio/ekin/11.mp3',
  './assets/audio/ekin/12.mp3',
  './assets/audio/ekin/enrichment.mp3',
  './assets/audio/ekin/support.mp3',
  './assets/audio/ekin/plan.mp3',
  './assets/audio/ekin/recent.mp3',
  './vendor/esm/app.js',
  // BEGIN generated modules
  './src/core/advanced_features.js',
  './src/core/app.js',
  './src/core/apparatus_detail.js',
  './src/core/ar_and_classroom.js',
  './src/core/architecture.js',
  './src/core/audio_fx.js',
  './src/core/campus_exhibitions.js',
  './src/core/canvas2d.js',
  './src/core/catalogue.js',
  './src/core/city_webgl/campus_icons.js',
  './src/core/city_webgl/campus_map.js',
  './src/core/city_webgl/campus_near_trees.js',
  './src/core/city_webgl/city_camera_rig.js',
  './src/core/city_webgl/city_game_quests.js',
  './src/core/city_webgl/city_hud_shell.js',
  './src/core/city_webgl/city_living_world.js',
  './src/core/city_webgl/city_motion.js',
  './src/core/city_webgl/city_physics_layer.js',
  './src/core/city_webgl/city_spatial_audio.js',
  './src/core/city_webgl/city_store.js',
  './src/core/city_webgl/classroom.js',
  './src/core/city_webgl/coast.js',
  './src/core/city_webgl/district_layout.js',
  './src/core/city_webgl/ege_campus_scene.js',
  './src/core/city_webgl/field_i18n.js',
  './src/core/city_webgl/field_journal.js',
  './src/core/city_webgl/field_lab.js',
  './src/core/city_webgl/field_scenarios.js',
  './src/core/city_webgl/field_strings.js',
  './src/core/city_webgl/grid.js',
  './src/core/city_webgl/interior_game_enhancer.js',
  './src/core/city_webgl/lab_transfer.js',
  './src/core/city_webgl/lens.js',
  './src/core/city_webgl/museum_interior_3d.js',
  './src/core/city_webgl/perf_optimizer.js',
  './src/core/city_webgl/player_car.js',
  './src/core/city_webgl/portraits_loader.js',
  './src/core/city_webgl/postfx_and_glb.js',
  './src/core/city_webgl/quay_exhibits.js',
  './src/core/city_webgl/quay_surfaces.js',
  './src/core/city_webgl/rail_math.js',
  './src/core/city_webgl/road_lab.js',
  './src/core/city_webgl/sandbox_lab_3d.js',
  './src/core/city_webgl/smartboard_and_touch.js',
  './src/core/city_webgl/special_campuses.js',
  './src/core/city_webgl/stations.js',
  './src/core/city_webgl/street.js',
  './src/core/city_webgl/street_sim.js',
  './src/core/city_webgl/tua_mission_center_3d.js',
  './src/core/city_webgl/tua_space_exhibits.js',
  './src/core/city_webgl/ty100_interactive_kit.js',
  './src/core/city_webgl/ty100_new_exhibits.js',
  './src/core/city_webgl/ty100_pavilion_3d.js',
  './src/core/companion_ekin_fiz.js',
  './src/core/design_tokens.js',
  './src/core/dialog_focus.js',
  './src/core/ekin_tips.js',
  './src/core/engine3d.js',
  './src/core/exhibit_models.js',
  './src/core/exhibit_style.js',
  './src/core/extra_lab_tools.js',
  './src/core/fiz_mascot.js',
  './src/core/formula_and_sweep.js',
  './src/core/generators.js',
  './src/core/home_city_webgl.js',
  './src/core/home_designs_catalog.js',
  './src/core/home_signature_atlas.js',
  './src/core/home_speech.js',
  './src/core/home_tf7.js',
  './src/core/i18n_shell.js',
  './src/core/ice_water.js',
  './src/core/lab_tools.js',
  './src/core/live_sensors.js',
  './src/core/locations.js',
  './src/core/machine_pbr.js',
  './src/core/math.js',
  './src/core/measurement_book.js',
  './src/core/medical_models.js',
  './src/core/micro_view.js',
  './src/core/oscilloscope.js',
  './src/core/physics_speech.js',
  './src/core/plant_models.js',
  './src/core/qr.js',
  './src/core/recorded_lessons.js',
  './src/core/repair_challenges.js',
  './src/core/resistor_bands.js',
  './src/core/rigs3d_discovery.js',
  './src/core/rigs3d_enrichment.js',
  './src/core/rigs3d_g10.js',
  './src/core/rigs3d_g11.js',
  './src/core/rigs3d_g12.js',
  './src/core/rigs3d_g9.js',
  './src/core/rigs3d_helpers.js',
  './src/core/rigs3d_registry.js',
  './src/core/rigs3d_studio.js',
  './src/core/rigs3d_supplementary.js',
  './src/core/rigs3d_tymm_enrichment_a.js',
  './src/core/rigs3d_tymm_enrichment_b.js',
  './src/core/rigs3d_tymm_support.js',
  './src/core/safety_signs.js',
  './src/core/sandbox_3d.js',
  './src/core/sandbox_3d_circuit_optics.js',
  './src/core/sandbox_3d_classical.js',
  './src/core/sandbox_3d_thermal.js',
  './src/core/sandbox_apparatus.js',
  './src/core/sandbox_curriculum_presets.js',
  './src/core/sandbox_experiments.js',
  './src/core/sandbox_heat.js',
  './src/core/sandbox_lab.js',
  './src/core/sandbox_modern_benches.js',
  './src/core/sandbox_save.js',
  './src/core/school_campus.js',
  './src/core/science_fair.js',
  './src/core/screen_visibility.js',
  './src/core/signal_models.js',
  './src/core/sim_enhancements.js',
  './src/core/socratic_missions.js',
  './src/core/stage_ux_tools.js',
  './src/core/student_diagrams.js',
  './src/core/student_questions.js',
  './src/core/studio_apparatus.js',
  './src/core/studio_fabrication.js',
  './src/core/studio_features.js',
  './src/core/studio_finish.js',
  './src/core/studio_machining.js',
  './src/core/studio_models.js',
  './src/core/studio_objects.js',
  './src/core/studio_power_tools.js',
  './src/core/studio_scenes.js',
  './src/core/studio_sets.js',
  './src/core/study_sheet.js',
  './src/core/three_loader.js',
  './src/core/transport_models.js',
  './src/core/turkish_narrator.js',
  './src/core/ui_font_scale.js',
  './src/core/video_tracker.js',
  './src/core/zirve/covers.js',
  './src/core/zirve/guides.js',
  './src/core/zirve/home.js',
  './src/core/zirve/icons.js',
  './src/core/zirve/places.js',
  './src/core/zirve/template.js',
  './src/sims/course_projects.js',
  './src/sims/curriculum_expansion_part1.js',
  './src/sims/curriculum_expansion_part2.js',
  './src/sims/doppler_visuals.js',
  './src/sims/enrichment_helpers.js',
  './src/sims/grade10/curriculum_additions.js',
  './src/sims/grade10/electricity.js',
  './src/sims/grade10/energy.js',
  './src/sims/grade10/enrichment_tymm.js',
  './src/sims/grade10/enrichment_tymm_extra.js',
  './src/sims/grade10/extra_simulations.js',
  './src/sims/grade10/extra_tymm.js',
  './src/sims/grade10/index.js',
  './src/sims/grade10/kinematics.js',
  './src/sims/grade10/support_tymm.js',
  './src/sims/grade10/wave_media.js',
  './src/sims/grade10/waves.js',
  './src/sims/grade11/circular_motion.js',
  './src/sims/grade11/dynamics.js',
  './src/sims/grade11/electromagnetism.js',
  './src/sims/grade11/enrichment_tymm.js',
  './src/sims/grade11/enrichment_tymm_extra.js',
  './src/sims/grade11/extra_simulations.js',
  './src/sims/grade11/extra_tymm_a.js',
  './src/sims/grade11/extra_tymm_b.js',
  './src/sims/grade11/index.js',
  './src/sims/grade11/optics.js',
  './src/sims/grade11/projectiles.js',
  './src/sims/grade11/self_induction_shadow.js',
  './src/sims/grade11/support_tymm.js',
  './src/sims/grade12/atomic_structure.js',
  './src/sims/grade12/enrichment_tymm.js',
  './src/sims/grade12/enrichment_tymm_extra.js',
  './src/sims/grade12/extra_simulations.js',
  './src/sims/grade12/extra_tymm.js',
  './src/sims/grade12/index.js',
  './src/sims/grade12/mechanics.js',
  './src/sims/grade12/modern.js',
  './src/sims/grade12/rutherford_scattering.js',
  './src/sims/grade12/shm.js',
  './src/sims/grade12/support_tymm.js',
  './src/sims/grade12/waves_em.js',
  './src/sims/grade9/branch_examples.js',
  './src/sims/grade9/caliper_micrometer.js',
  './src/sims/grade9/curriculum_additions.js',
  './src/sims/grade9/enrichment_tymm.js',
  './src/sims/grade9/enrichment_tymm_extra.js',
  './src/sims/grade9/extra_simulations.js',
  './src/sims/grade9/extra_tymm.js',
  './src/sims/grade9/fluids.js',
  './src/sims/grade9/fundamental_forces.js',
  './src/sims/grade9/g9_visual_kit.js',
  './src/sims/grade9/heat_science.js',
  './src/sims/grade9/index.js',
  './src/sims/grade9/motion_types.js',
  './src/sims/grade9/physics_six_worlds.js',
  './src/sims/grade9/support_tymm.js',
  './src/sims/grade9/unit1_alternatives.js',
  './src/sims/grade9/unit_projects.js',
  './src/sims/grade9/vectors_motion.js',
  './src/sims/index.js',
  './src/sims/realistic_sprites.js',
  './src/sims/studio_illustration.js',
  './assets/zirve/brake.webp',
  './assets/zirve/catch.webp',
  './assets/zirve/coil.webp',
  './assets/zirve/dive.webp',
  './assets/zirve/ice.webp',
  './assets/zirve/levitate.webp',
  './assets/zirve/light.webp',
  './assets/zirve/logo.svg',
  './assets/zirve/magnet.webp',
  './assets/zirve/power.webp',
  './assets/zirve/previews/brake.webp',
  './assets/zirve/previews/catch.webp',
  './assets/zirve/previews/coil.webp',
  './assets/zirve/previews/dive.webp',
  './assets/zirve/previews/ice.webp',
  './assets/zirve/previews/levitate.webp',
  './assets/zirve/previews/light.webp',
  './assets/zirve/previews/magnet.webp',
  './assets/zirve/previews/power.webp',
  './assets/zirve/previews/scope.webp',
  './assets/zirve/previews/space.webp',
  './assets/zirve/previews/string.webp',
  './assets/zirve/previews/water.webp',
  './assets/zirve/previews/wheel.webp',
  './assets/zirve/previews/wind.webp',
  './assets/zirve/scenes/10.1.1-destek.webp',
  './assets/zirve/scenes/10.1.1.webp',
  './assets/zirve/scenes/10.1.2.webp',
  './assets/zirve/scenes/10.1.3-fren.webp',
  './assets/zirve/scenes/10.1.3-zengin.webp',
  './assets/zirve/scenes/10.1.3.webp',
  './assets/zirve/scenes/10.2.1-destek.webp',
  './assets/zirve/scenes/10.2.1.webp',
  './assets/zirve/scenes/10.2.2.webp',
  './assets/zirve/scenes/10.2.3.webp',
  './assets/zirve/scenes/10.2.4.webp',
  './assets/zirve/scenes/10.2.5-zengin.webp',
  './assets/zirve/scenes/10.2.5.webp',
  './assets/zirve/scenes/10.3.1.webp',
  './assets/zirve/scenes/10.3.2-destek.webp',
  './assets/zirve/scenes/10.3.2.webp',
  './assets/zirve/scenes/10.3.3-direnc.webp',
  './assets/zirve/scenes/10.3.3-zengin.webp',
  './assets/zirve/scenes/10.3.3.webp',
  './assets/zirve/scenes/10.3.4-destek.webp',
  './assets/zirve/scenes/10.3.4-lamba.webp',
  './assets/zirve/scenes/10.3.4-olcum.webp',
  './assets/zirve/scenes/10.3.4-zengin.webp',
  './assets/zirve/scenes/10.3.4.webp',
  './assets/zirve/scenes/10.3.5-zengin.webp',
  './assets/zirve/scenes/10.3.5.webp',
  './assets/zirve/scenes/10.3.6.webp',
  './assets/zirve/scenes/10.3.7.webp',
  './assets/zirve/scenes/10.4.1-zengin.webp',
  './assets/zirve/scenes/10.4.1.webp',
  './assets/zirve/scenes/10.4.2-destek.webp',
  './assets/zirve/scenes/10.4.2.webp',
  './assets/zirve/scenes/10.4.3.webp',
  './assets/zirve/scenes/10.4.4-girisim.webp',
  './assets/zirve/scenes/10.4.4-ortam.webp',
  './assets/zirve/scenes/10.4.4.webp',
  './assets/zirve/scenes/10.4.5.webp',
  './assets/zirve/scenes/10.4.6-doppler.webp',
  './assets/zirve/scenes/10.4.6-ses.webp',
  './assets/zirve/scenes/10.4.6-zengin.webp',
  './assets/zirve/scenes/10.4.6.webp',
  './assets/zirve/scenes/10.4.7.webp',
  './assets/zirve/scenes/11.1.1-vakum.webp',
  './assets/zirve/scenes/11.1.1.webp',
  './assets/zirve/scenes/11.1.10-kepler.webp',
  './assets/zirve/scenes/11.1.10-yatay.webp',
  './assets/zirve/scenes/11.1.10-zengin.webp',
  './assets/zirve/scenes/11.1.10.webp',
  './assets/zirve/scenes/11.1.2-destek.webp',
  './assets/zirve/scenes/11.1.2-dusey.webp',
  './assets/zirve/scenes/11.1.2-zengin.webp',
  './assets/zirve/scenes/11.1.2.webp',
  './assets/zirve/scenes/11.1.3-destek.webp',
  './assets/zirve/scenes/11.1.3-egik.webp',
  './assets/zirve/scenes/11.1.3-zengin.webp',
  './assets/zirve/scenes/11.1.3.webp',
  './assets/zirve/scenes/11.1.4-destek.webp',
  './assets/zirve/scenes/11.1.4.webp',
  './assets/zirve/scenes/11.1.5-asansor.webp',
  './assets/zirve/scenes/11.1.5.webp',
  './assets/zirve/scenes/11.1.6.webp',
  './assets/zirve/scenes/11.1.7.webp',
  './assets/zirve/scenes/11.1.8.webp',
  './assets/zirve/scenes/11.1.9-konik.webp',
  './assets/zirve/scenes/11.1.9-silindir.webp',
  './assets/zirve/scenes/11.1.9-zengin.webp',
  './assets/zirve/scenes/11.1.9.webp',
  './assets/zirve/scenes/11.2.1-elektroskop.webp',
  './assets/zirve/scenes/11.2.1.webp',
  './assets/zirve/scenes/11.2.10.webp',
  './assets/zirve/scenes/11.2.11-ozinduksiyon.webp',
  './assets/zirve/scenes/11.2.11-ray.webp',
  './assets/zirve/scenes/11.2.11-zengin.webp',
  './assets/zirve/scenes/11.2.11.webp',
  './assets/zirve/scenes/11.2.12.webp',
  './assets/zirve/scenes/11.2.13-iletim.webp',
  './assets/zirve/scenes/11.2.13.webp',
  './assets/zirve/scenes/11.2.2-zengin.webp',
  './assets/zirve/scenes/11.2.2.webp',
  './assets/zirve/scenes/11.2.3.webp',
  './assets/zirve/scenes/11.2.4-zengin.webp',
  './assets/zirve/scenes/11.2.4.webp',
  './assets/zirve/scenes/11.2.5.webp',
  './assets/zirve/scenes/11.2.6.webp',
  './assets/zirve/scenes/11.2.7.webp',
  './assets/zirve/scenes/11.2.8-lorentz.webp',
  './assets/zirve/scenes/11.2.8-paralel.webp',
  './assets/zirve/scenes/11.2.8.webp',
  './assets/zirve/scenes/11.2.9.webp',
  './assets/zirve/scenes/11.3.1-golge.webp',
  './assets/zirve/scenes/11.3.1.webp',
  './assets/zirve/scenes/11.3.10-goz.webp',
  './assets/zirve/scenes/11.3.10-zengin.webp',
  './assets/zirve/scenes/11.3.10.webp',
  './assets/zirve/scenes/11.3.2.webp',
  './assets/zirve/scenes/11.3.3.webp',
  './assets/zirve/scenes/11.3.4-destek.webp',
  './assets/zirve/scenes/11.3.4.webp',
  './assets/zirve/scenes/11.3.5-destek.webp',
  './assets/zirve/scenes/11.3.5-zengin.webp',
  './assets/zirve/scenes/11.3.5.webp',
  './assets/zirve/scenes/11.3.6.webp',
  './assets/zirve/scenes/11.3.7.webp',
  './assets/zirve/scenes/11.3.8.webp',
  './assets/zirve/scenes/11.3.9.webp',
  './assets/zirve/scenes/12.1.1-destek.webp',
  './assets/zirve/scenes/12.1.1-makineler.webp',
  './assets/zirve/scenes/12.1.1.webp',
  './assets/zirve/scenes/12.1.2.webp',
  './assets/zirve/scenes/12.1.3-zengin.webp',
  './assets/zirve/scenes/12.1.3.webp',
  './assets/zirve/scenes/12.1.4-zengin.webp',
  './assets/zirve/scenes/12.1.4.webp',
  './assets/zirve/scenes/12.1.5.webp',
  './assets/zirve/scenes/12.1.6.webp',
  './assets/zirve/scenes/12.2.1-destek.webp',
  './assets/zirve/scenes/12.2.1.webp',
  './assets/zirve/scenes/12.2.2-bhh.webp',
  './assets/zirve/scenes/12.2.2-zengin.webp',
  './assets/zirve/scenes/12.2.2.webp',
  './assets/zirve/scenes/12.2.3.webp',
  './assets/zirve/scenes/12.2.4.webp',
  './assets/zirve/scenes/12.2.5.webp',
  './assets/zirve/scenes/12.2.6-zengin.webp',
  './assets/zirve/scenes/12.2.6.webp',
  './assets/zirve/scenes/12.3.1.webp',
  './assets/zirve/scenes/12.3.2.webp',
  './assets/zirve/scenes/12.3.3-destek.webp',
  './assets/zirve/scenes/12.3.3.webp',
  './assets/zirve/scenes/12.3.4.webp',
  './assets/zirve/scenes/12.3.5-zengin.webp',
  './assets/zirve/scenes/12.3.5.webp',
  './assets/zirve/scenes/12.3.6.webp',
  './assets/zirve/scenes/12.3.7-zengin.webp',
  './assets/zirve/scenes/12.3.7.webp',
  './assets/zirve/scenes/12.4.1.webp',
  './assets/zirve/scenes/12.4.2-compton.webp',
  './assets/zirve/scenes/12.4.2-destek.webp',
  './assets/zirve/scenes/12.4.2.webp',
  './assets/zirve/scenes/12.4.3.webp',
  './assets/zirve/scenes/12.4.4-destek.webp',
  './assets/zirve/scenes/12.4.4-zengin.webp',
  './assets/zirve/scenes/12.4.4.webp',
  './assets/zirve/scenes/12.4.5.webp',
  './assets/zirve/scenes/12.4.6.webp',
  './assets/zirve/scenes/12.4.7-rutherford.webp',
  './assets/zirve/scenes/12.4.7.webp',
  './assets/zirve/scenes/12.4.8-radyoaktivite.webp',
  './assets/zirve/scenes/12.4.8.webp',
  './assets/zirve/scenes/9.1.1-yontem.webp',
  './assets/zirve/scenes/9.1.1.webp',
  './assets/zirve/scenes/9.1.2.webp',
  './assets/zirve/scenes/9.1.3.webp',
  './assets/zirve/scenes/9.1.4.webp',
  './assets/zirve/scenes/9.2.1-kumpas.webp',
  './assets/zirve/scenes/9.2.1.webp',
  './assets/zirve/scenes/9.2.2.webp',
  './assets/zirve/scenes/9.2.3.webp',
  './assets/zirve/scenes/9.2.4-destek.webp',
  './assets/zirve/scenes/9.2.4-zengin.webp',
  './assets/zirve/scenes/9.2.4.webp',
  './assets/zirve/scenes/9.2.5.webp',
  './assets/zirve/scenes/9.2.6-destek.webp',
  './assets/zirve/scenes/9.2.6-zengin.webp',
  './assets/zirve/scenes/9.2.6.webp',
  './assets/zirve/scenes/9.2.7.webp',
  './assets/zirve/scenes/9.3.1.webp',
  './assets/zirve/scenes/9.3.2-uboru.webp',
  './assets/zirve/scenes/9.3.2.webp',
  './assets/zirve/scenes/9.3.3.webp',
  './assets/zirve/scenes/9.3.4-manometre.webp',
  './assets/zirve/scenes/9.3.4.webp',
  './assets/zirve/scenes/9.3.5-destek.webp',
  './assets/zirve/scenes/9.3.5-tasirma.webp',
  './assets/zirve/scenes/9.3.5-zengin.webp',
  './assets/zirve/scenes/9.3.5.webp',
  './assets/zirve/scenes/9.3.6.webp',
  './assets/zirve/scenes/9.3.7-destek.webp',
  './assets/zirve/scenes/9.3.7-kanat.webp',
  './assets/zirve/scenes/9.3.7-zengin.webp',
  './assets/zirve/scenes/9.3.7.webp',
  './assets/zirve/scenes/9.4.1-genlesme.webp',
  './assets/zirve/scenes/9.4.1.webp',
  './assets/zirve/scenes/9.4.2-zengin.webp',
  './assets/zirve/scenes/9.4.2.webp',
  './assets/zirve/scenes/9.4.3-destek.webp',
  './assets/zirve/scenes/9.4.3.webp',
  './assets/zirve/scenes/9.4.4-buzsu.webp',
  './assets/zirve/scenes/9.4.4.webp',
  './assets/zirve/scenes/9.4.5-zengin.webp',
  './assets/zirve/scenes/9.4.5.webp',
  './assets/zirve/scenes/9.4.6-zengin.webp',
  './assets/zirve/scenes/9.4.6.webp',
  './assets/zirve/scope.webp',
  './assets/zirve/space.webp',
  './assets/zirve/string.webp',
  './assets/zirve/water.webp',
  './assets/zirve/wheel.webp',
  './assets/zirve/wind.webp',
  // END generated modules
  './assets/icon_app.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/apple-touch-icon.png',
  './assets/og-preview.png',
  './assets/scientists/licenses.html',
  './assets/bench_oak.jpg',
  './assets/brushed_steel.jpg',
  './assets/ekin_avatar.webp',
  './assets/ekin_cutout.webp',
  './assets/fiz-portrait.webp',
  './assets/fiz-question.webp',
  './assets/rcd_human.png',
  './assets/rcd_human_shock.png',
  './assets/lab/locations/aerodynamics_workshop.webp',
  './assets/lab/locations/alps_field.webp',
  './assets/lab/locations/autoshop_01.webp',
  './assets/lab/locations/autumn_meadow.webp',
  './assets/lab/locations/blue_photo_studio.webp',
  './assets/lab/locations/clean_asphalt_diff.webp',
  './assets/lab/locations/clean_asphalt_nor_gl.webp',
  './assets/lab/locations/evening_road_01.webp',
  './assets/lab/locations/grass_ground_diff.webp',
  './assets/lab/locations/grass_ground_nor_gl.webp',
  './assets/lab/locations/hospital_room.webp',
  './assets/lab/locations/industrial_pipe_and_valve_01.webp',
  './assets/lab/locations/machine_shop_01.webp',
  './assets/lab/locations/metal_plate_02_diff.webp',
  './assets/lab/locations/metal_plate_02_nor_gl.webp',
  './assets/lab/locations/rooftop_day.webp',
  './assets/lab/locations/rooftop_night.webp',
  './assets/lab/locations/rubber_tiles_diff.webp',
  './assets/lab/locations/rubber_tiles_nor_gl.webp',
  './assets/lab/locations/rural_asphalt_road.webp',
  './assets/lab/locations/small_hangar_01.webp',
  './assets/lab/locations/smooth_concrete_floor_diff.webp',
  './assets/lab/locations/smooth_concrete_floor_nor_gl.webp',
  './assets/lab/locations/university_workshop.webp',
  './assets/lab/locations/vintage_measuring_lab.webp',
  './assets/lab/locations/wood_table_diff.webp',
  './assets/lab/locations/wood_table_nor_gl.webp',
  './assets/lab/graphite.webp',
  './assets/lab/mode-simulation.webp',
  './assets/lab/mode-task.webp',
  './assets/lab/units/9-1-simulation.webp',
  './assets/lab/units/9-1-task.webp',
  './assets/lab/units/9-2-simulation.webp',
  './assets/lab/units/9-2-task.webp',
  './assets/lab/units/9-3-simulation.webp',
  './assets/lab/units/9-3-task.webp',
  './assets/lab/units/9-4-simulation.webp',
  './assets/lab/units/9-4-task.webp',
  './assets/lab/units/10-1-simulation.webp',
  './assets/lab/units/10-1-task.webp',
  './assets/lab/units/10-2-simulation.webp',
  './assets/lab/units/10-2-task.webp',
  './assets/lab/units/10-3-simulation.webp',
  './assets/lab/units/10-3-task.webp',
  './assets/lab/units/10-4-simulation.webp',
  './assets/lab/units/10-4-task.webp',
  './assets/lab/units/11-1-simulation.webp',
  './assets/lab/units/11-1-task.webp',
  './assets/lab/units/11-2-simulation.webp',
  './assets/lab/units/11-2-task.webp',
  './assets/lab/units/11-3-simulation.webp',
  './assets/lab/units/11-3-task.webp',
  './assets/lab/units/12-1-simulation.webp',
  './assets/lab/units/12-1-task.webp',
  './assets/lab/units/12-2-simulation.webp',
  './assets/lab/units/12-2-task.webp',
  './assets/lab/units/12-3-simulation.webp',
  './assets/lab/units/12-3-task.webp',
  './assets/lab/units/12-4-simulation.webp',
  './assets/lab/units/12-4-task.webp',
  './assets/lab/circuit-hardware.webp',
  './assets/lab/optical-hardware.webp',
  './assets/home/cezeri-book-stage.jpg',
  './assets/home/stage-cezeri.jpg',
  './assets/home/stage-pendulum.jpg',
  './assets/home/stage-prism.jpg',
  './assets/home/stage-wave.jpg',
  './assets/home/turkiye-relief-stage.jpg',
  './assets/home/tua-space-stage.jpg',
  './assets/home/tech-museum-stage.jpg',
  './assets/home/bento-daily.jpg',
  './assets/home/bento-resume.jpg',
  './assets/home/bento-city.jpg',
  './assets/stations/station-observe.jpg',
  './assets/stations/station-motion.jpg',
  './assets/stations/station-fluids.jpg',
  './assets/stations/station-heat.jpg',
  './assets/stations/station-optics.jpg',
  './assets/stations/station-waves.jpg',
  './assets/stations/station-magnetism.jpg',
  './assets/stations/station-career.jpg',
  './vendor/fonts/Outfit-Latin.woff2',
  './vendor/fonts/Outfit-LatinExt.woff2',
  './vendor/fonts/Outfit-OFL.txt',
  './vendor/fonts/JetBrainsMono-Latin.woff2',
  './vendor/fonts/JetBrainsMono-LatinExt.woff2',
  './vendor/fonts/JetBrainsMono-Greek.woff2',
  './vendor/fonts/JetBrainsMono-OFL.txt',
];

const offlineURLs = new Set(OFFLINE_FILES.map((file) => new URL(file, scope).href));
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const urls = [...offlineURLs];
    const concurrency = 8;
    for (let i = 0; i < urls.length; i += concurrency) {
      const slice = urls.slice(i, i + concurrency);
      await Promise.all(slice.map((url) => cache.add(new Request(url, { cache: 'reload' }))));
    }
    await cacheModules(cache, new URL('vendor/esm/app.js', scope).href);
    await preserveMedia(cache);
    if (typeof self.skipWaiting === 'function') await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) =>
      key !== cacheName && key.startsWith(cachePrefix)
    ).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function audioResponse(request, key, cache) {
  let fullResponse = await cache.match(key);
  if (!fullResponse) {
    // Download the complete recording once so subsequent playback and seeking
    // also work offline. Browser media elements initially request a byte range.
    fullResponse = await fetch(key, { cache: 'reload' });
    if (fullResponse.status !== 200) return fullResponse;
    try {
      await cache.put(key, fullResponse.clone());
    } catch (error) {
      console.warn('[sw] Could not cache recording:', key, error);
    }
  }

  const range = request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/i);
  if (!range || (!range[1] && !range[2])) return fullResponse;

  const bytes = await fullResponse.arrayBuffer();
  const length = bytes.byteLength;
  const start = range[1] ? Number(range[1]) : Math.max(0, length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), length - 1) : length - 1;
  if (start > end || start >= length) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${length}` },
    });
  }

  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${length}`,
      'Content-Length': String(end - start + 1),
      'Content-Type': fullResponse.headers.get('Content-Type') ?? 'audio/mpeg',
    },
  });
}

const lazyPortraitPrefix = new URL('assets/scientists/portraits/', scope).href;
const lazyTy100Prefix = new URL('assets/ty100/', scope).href;
const lazyExhibitsPrefix = new URL('assets/exhibits/', scope).href;
const lazyEkinPrefix = new URL('assets/ekin_', scope).href;
const lazyModelsPrefix = new URL('assets/models/', scope).href;
const lazyDecodersPrefix = new URL('vendor/decoders/', scope).href;
const lazyEsmPrefix = new URL('vendor/esm/', scope).href;
const audioPrefix = new URL('assets/audio/', scope).href;

async function cacheFirstAsset(request, key, cache, reload = false) {
  const cached = await cache.match(key);
  if (cached) return cached;
  const response = await fetch(reload ? new Request(request, { cache: 'reload' }) : request);
  if (response && response.status === 200) {
    try {
      await cache.put(key, response.clone());
    } catch (error) {
      console.warn('[sw] Could not cache city asset:', key, error);
    }
  }
  return response;
}

// Pin the entry and its split modules to the shell that references them.
async function cacheModules(cache, url, seen = new Set()) {
  if (seen.has(url)) return;
  seen.add(url);
  if (!offlineURLs.has(url)) await cache.add(new Request(url, { cache: 'reload' }));
  const code = await (await cache.match(url)).text();
  const imports = code.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.\/[a-z0-9_]+-[A-Z0-9]{8}\.js)["']/g);
  await Promise.all(Array.from(imports, ([, path]) => cacheModules(cache, new URL(path, url).href, seen)));
}

async function mediaManifest(cache) {
  const response = await cache.match(new URL('assets/offline-media.json', scope).href);
  return response.json();
}

// Migrate only downloaded, byte-identical assets. A changed recording must not
// silently keep playing an earlier lesson after an upgrade.
async function preserveMedia(cache) {
  const hashes = await mediaManifest(cache);
  for (const name of await caches.keys()) {
    if (!name.startsWith(cachePrefix) || name === cacheName) continue;
    const previous = await caches.open(name);
    for (const { url } of await previous.keys()) {
      if (!url.startsWith(scope)) continue;
      const expected = hashes[url.slice(scope.length)];
      if (!expected || await cache.match(url)) continue;
      const response = await previous.match(url);
      if (!response || response.status !== 200) continue;
      const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
      const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      if (actual === expected) await cache.put(url, response);
    }
  }
}

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'offline-media' || !event.ports[0]) return;
  const port = event.ports[0];
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const paths = Object.keys(await mediaManifest(cache));
    const packs = {
      campus: paths.filter(path =>
        path.startsWith('assets/campus/') ||
        path.startsWith('assets/exhibits/') ||
        path.startsWith('assets/models/') ||
        path.startsWith('assets/ty100/') ||
        path.startsWith('assets/scientists/')
      ),
      audio: paths.filter(path => path.endsWith('.mp3'))
    };
    const present = new Set((await cache.keys()).map(request => request.url));
    for (const [id, files] of Object.entries(packs)) {
      const missing = files.map(path => new URL(path, scope).href).filter(url => !present.has(url));
      let ready = files.length - missing.length;
      const report = () => port.postMessage({ id, ready, total: files.length });
      report();
      if (event.data.download !== id) continue;
      for (let i = 0; i < missing.length; i += 4) {
        await Promise.all(missing.slice(i, i + 4).map(async url => {
          await cache.add(new Request(url, { cache: 'reload' }));
          ready++;
        }));
        report();
      }
    }
    port.postMessage({ done: true });
  })().catch(() => port.postMessage({ error: true })));
});

async function networkFirstAsset(request, key, cache) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 3500) : null;
  try {
    const response = await fetch(new Request(request, {
      cache: 'no-cache',
      ...(controller ? { signal: controller.signal } : {})
    }));
    if (response && response.status === 200) {
      try { await cache.put(key, response.clone()); } catch (error) {
        console.warn('[sw] Could not cache campus code asset:', key, error);
      }
      return response;
    }
  } catch {} finally {
    if (timer) clearTimeout(timer);
  }
  return (await cache.match(key)) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = url.href;
  const isAudioAsset = key.startsWith(audioPrefix) && url.pathname.endsWith('.mp3');
  const isCampusDisplayAsset = key === new URL('assets/models/ege9_lite.glb', scope).href ||
    key === new URL('assets/models/ege-campus-preview.webp', scope).href;
  const campusPrefix = new URL('assets/campus/', scope).href;
  const isCampusCodeAsset = key.startsWith(campusPrefix) && /\.(js|html|css|json)$/i.test(url.pathname);
  const isLazyCityAsset =
    (key.startsWith(campusPrefix) && !isCampusCodeAsset) ||
    (key.startsWith(lazyExhibitsPrefix) && /\.(jpe?g|png|webp)$/i.test(url.pathname)) ||
    (key.startsWith(lazyPortraitPrefix) && /\.(jpe?g|png|webp)$/i.test(url.pathname)) ||
    (key.startsWith(lazyTy100Prefix) && /\.(glb|jpe?g|png|webp|json)$/i.test(url.pathname)) ||
    (key.startsWith(lazyEkinPrefix) && /\.(jpe?g|png|webp)$/i.test(url.pathname)) ||
    isCampusDisplayAsset ||
    (key.startsWith(lazyModelsPrefix) && /\.(glb|ktx2)$/i.test(url.pathname)) ||
    (key.startsWith(lazyDecodersPrefix) && /\.(js|wasm)$/i.test(url.pathname)) ||
    (key.startsWith(lazyEsmPrefix) && /-[A-Z0-9]{8}\.js$/.test(url.pathname));
  if (!offlineURLs.has(key) && !isAudioAsset && !isCampusCodeAsset && !isLazyCityAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      if (isAudioAsset) return await audioResponse(request, key, cache);
      if (isCampusCodeAsset) return await networkFirstAsset(request, key, cache);
      if (isLazyCityAsset) return await cacheFirstAsset(request, key, cache, isCampusDisplayAsset || key.startsWith(lazyPortraitPrefix));
      // Never replace a single live shell resource while another release installs.
      return (await cache.match(key)) || await fetch(request);
    } catch {
      return Response.error();
    }
  })());
});
