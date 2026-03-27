# Keyframe Easer - 설치 가이드

## 1. 개발 모드 활성화 (서명 없는 확장 허용)

Windows 레지스트리 편집:
1. `Win + R` → `regedit` 실행
2. 경로 이동: `HKEY_CURRENT_USER\Software\Adobe\CSXS.11`
   - 폴더가 없으면 새로 만들기 (Premiere Pro 버전에 따라 CSXS.9, CSXS.10, CSXS.11 등)
3. 문자열 값 추가: `PlayerDebugMode` = `1`

## 2. 확장 설치

`KeyframeEaser` 폴더 전체를 아래 경로에 복사:

```
C:\Users\%USERNAME%\AppData\Roaming\Adobe\CEP\extensions\com.hannah.keyframe-easer\
```

폴더 구조가 이렇게 되어야 합니다:
```
com.hannah.keyframe-easer/
  CSXS/
    manifest.xml
  client/
    index.html
    CSInterface.js
    main.js (없어도 됨)
  host/
    keyframe-easer.jsx
  .debug
```

## 3. Premiere Pro에서 열기

1. Premiere Pro 재시작
2. Window > Extensions > Keyframe Easer

## 4. 사용법

1. 타임라인에서 클립 선택
2. 패널에서 "Refresh" 클릭 → 키프레임 있는 프로퍼티 목록 표시
3. 적용할 프로퍼티 체크 (또는 "모든 프로퍼티에 적용")
4. 커브 조정 (프리셋 선택 또는 드래그)
5. "Apply Easing" 클릭
6. 되돌리기: Ctrl+Z

## 버전 호환

- Premiere Pro CC 2019 이상
- CEP 9.0 ~ 11.x
